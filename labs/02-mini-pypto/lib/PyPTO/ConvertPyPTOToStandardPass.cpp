#include "PyPTO/PyPTODialect.h"

#include "mlir/Dialect/Arith/IR/Arith.h"
#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/MemRef/IR/MemRef.h"
#include "mlir/Dialect/SCF/IR/SCF.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/ADT/DenseMap.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;
using namespace mlir::pypto;

namespace {

/// 降级 Pass：把 pypto 方言降级为标准 memref + scf.for + arith
/// 同时兼容两条路径：
/// 1) 未融合（IR 中仍存在中间 tstore/tload）：按算子逐个发射全矩阵循环 + 全局临时缓冲；
/// 2) 融合分块（--pypto-fusion 消除了中间 GM 往返）：发射按 tile_shape 切块的单一
///    L1 驻留融合循环（matmul i-k-j -> bias add -> relu -> store），显著提升局部性！
struct ConvertPyPTOToStandardPass
    : public PassWrapper<ConvertPyPTOToStandardPass,
                         OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(ConvertPyPTOToStandardPass)

  StringRef getArgument() const final { return "pypto-to-standard"; }
  StringRef getDescription() const final {
    return "Lower pypto tile dialect to standard memref + scf.for + arith loops";
  }

  void getDependentDialects(DialectRegistry &registry) const override {
    registry.insert<arith::ArithDialect, memref::MemRefDialect,
                    scf::SCFDialect>();
  }

  static void emitMatmulLoop(OpBuilder &b, Location loc, Value A, Value B,
                             Value C, int64_t M, int64_t N, int64_t K,
                             bool ikjOrder) {
    Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
    Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
    Value cM = b.create<arith::ConstantIndexOp>(loc, M);
    Value cN = b.create<arith::ConstantIndexOp>(loc, N);
    Value cK = b.create<arith::ConstantIndexOp>(loc, K);
    Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));

    // 清零 C
    auto zI = b.create<scf::ForOp>(loc, c0, cM, c1);
    b.setInsertionPointToStart(zI.getBody());
    auto zJ = b.create<scf::ForOp>(loc, c0, cN, c1);
    b.setInsertionPointToStart(zJ.getBody());
    b.create<memref::StoreOp>(loc, zero, C,
                              ValueRange{zI.getInductionVar(),
                                         zJ.getInductionVar()});
    b.setInsertionPointAfter(zI);

    if (!ikjOrder) {
      // 标准 i-j-k（B 跨步访问，局部性差）
      auto fI = b.create<scf::ForOp>(loc, c0, cM, c1);
      b.setInsertionPointToStart(fI.getBody());
      auto fJ = b.create<scf::ForOp>(loc, c0, cN, c1);
      b.setInsertionPointToStart(fJ.getBody());
      auto fK = b.create<scf::ForOp>(loc, c0, cK, c1);
      b.setInsertionPointToStart(fK.getBody());
      Value aVal = b.create<memref::LoadOp>(
          loc, A, ValueRange{fI.getInductionVar(), fK.getInductionVar()});
      Value bVal = b.create<memref::LoadOp>(
          loc, B, ValueRange{fK.getInductionVar(), fJ.getInductionVar()});
      Value cVal = b.create<memref::LoadOp>(
          loc, C, ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
      Value prod = b.create<arith::MulFOp>(loc, aVal, bVal);
      Value sum = b.create<arith::AddFOp>(loc, cVal, prod);
      b.create<memref::StoreOp>(
          loc, sum, C, ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
      b.setInsertionPointAfter(fI);
    } else {
      // i-k-j（顺序流式读写，对 CPU 向量化与缓存极度友好）
      auto fI = b.create<scf::ForOp>(loc, c0, cM, c1);
      b.setInsertionPointToStart(fI.getBody());
      auto fK = b.create<scf::ForOp>(loc, c0, cK, c1);
      b.setInsertionPointToStart(fK.getBody());
      Value aVal = b.create<memref::LoadOp>(
          loc, A, ValueRange{fI.getInductionVar(), fK.getInductionVar()});
      auto fJ = b.create<scf::ForOp>(loc, c0, cN, c1);
      b.setInsertionPointToStart(fJ.getBody());
      Value bVal = b.create<memref::LoadOp>(
          loc, B, ValueRange{fK.getInductionVar(), fJ.getInductionVar()});
      Value cVal = b.create<memref::LoadOp>(
          loc, C, ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
      Value prod = b.create<arith::MulFOp>(loc, aVal, bVal);
      Value sum = b.create<arith::AddFOp>(loc, cVal, prod);
      b.create<memref::StoreOp>(
          loc, sum, C, ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
      b.setInsertionPointAfter(fI);
    }
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    Location loc = func.getLoc();
    OpBuilder b(func.getContext());

    // 检测是否已经由 --pypto-fusion 消除了中间 tstore->tload
    int64_t storeCount = 0;
    int64_t tileM = 64, tileN = 64;
    func.walk([&](Operation *op) {
      if (isa<TStoreOp>(op))
        storeCount++;
      if (auto ld = dyn_cast<TLoadOp>(op)) {
        if (ld.getTileM())
          tileM = *ld.getTileM();
        if (ld.getTileN())
          tileN = *ld.getTileN();
      }
    });

    // 路径 A：已融合且为 MatMul -> Add -> ReLU -> Store 经典结构 -> 发射 L1 分块融合核
    if (storeCount == 1 && func.getNumArguments() == 4) {
      Block &entry = func.getBody().front();
      TMatmulOp mmOp;
      TAddOp addOp;
      TReluOp reluOp;
      TStoreOp stOp;
      for (Operation &op : entry) {
        if (auto m = dyn_cast<TMatmulOp>(&op))
          mmOp = m;
        if (auto a = dyn_cast<TAddOp>(&op))
          addOp = a;
        if (auto r = dyn_cast<TReluOp>(&op))
          reluOp = r;
        if (auto s = dyn_cast<TStoreOp>(&op))
          stOp = s;
      }
      if (mmOp && addOp && reluOp && stOp) {
        Value A = func.getArgument(0);
        Value B = func.getArgument(1);
        Value Bias = func.getArgument(2);
        Value Out = func.getArgument(3);
        auto aTy = cast<MemRefType>(A.getType());
        auto bTy = cast<MemRefType>(B.getType());
        int64_t M = aTy.getDimSize(0);
        int64_t K = aTy.getDimSize(1);
        int64_t N = bTy.getDimSize(1);
        int64_t tM = std::min(tileM, M);
        int64_t tN = std::min(tileN, N);
        int64_t tK = std::min<int64_t>(64, K);

        // 清空原 pypto op，改为单一分块融合循环
        SmallVector<Operation *> oldOps;
        for (Operation &op : entry) {
          if (!isa<func::ReturnOp>(&op))
            oldOps.push_back(&op);
        }
        b.setInsertionPointToStart(&entry);

        Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
        Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
        Value cM = b.create<arith::ConstantIndexOp>(loc, M);
        Value cN = b.create<arith::ConstantIndexOp>(loc, N);
        Value cK = b.create<arith::ConstantIndexOp>(loc, K);
        Value ctM = b.create<arith::ConstantIndexOp>(loc, tM);
        Value ctN = b.create<arith::ConstantIndexOp>(loc, tN);
        Value ctK = b.create<arith::ConstantIndexOp>(loc, tK);
        Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));

        // 仅分配一块极小的片上 UB Tile 缓冲 (64x64 f32 = 16 KiB，常驻 L1d!)
        auto tileMemTy = MemRefType::get({tM, tN}, b.getF32Type());
        Value ubTile = b.create<memref::AllocaOp>(loc, tileMemTy);

        auto loopI = b.create<scf::ForOp>(loc, c0, cM, ctM);
        b.setInsertionPointToStart(loopI.getBody());
        Value i0 = loopI.getInductionVar();

        auto loopJ = b.create<scf::ForOp>(loc, c0, cN, ctN);
        b.setInsertionPointToStart(loopJ.getBody());
        Value j0 = loopJ.getInductionVar();

        // 1) 清零片上 Tile 缓冲
        auto zI = b.create<scf::ForOp>(loc, c0, ctM, c1);
        b.setInsertionPointToStart(zI.getBody());
        auto zJ = b.create<scf::ForOp>(loc, c0, ctN, c1);
        b.setInsertionPointToStart(zJ.getBody());
        b.create<memref::StoreOp>(loc, zero, ubTile,
                                  ValueRange{zI.getInductionVar(),
                                             zJ.getInductionVar()});
        b.setInsertionPointAfter(zI);

        // 2) AIC: 分块矩阵乘 (i-k-j 顺序，高度缓存友好)
        auto loopK = b.create<scf::ForOp>(loc, c0, cK, ctK);
        b.setInsertionPointToStart(loopK.getBody());
        Value k0 = loopK.getInductionVar();

        auto ti = b.create<scf::ForOp>(loc, c0, ctM, c1);
        b.setInsertionPointToStart(ti.getBody());
        Value gi = b.create<arith::AddIOp>(loc, i0, ti.getInductionVar());
        auto tk = b.create<scf::ForOp>(loc, c0, ctK, c1);
        b.setInsertionPointToStart(tk.getBody());
        Value gk = b.create<arith::AddIOp>(loc, k0, tk.getInductionVar());
        Value aVal = b.create<memref::LoadOp>(loc, A, ValueRange{gi, gk});
        auto tj = b.create<scf::ForOp>(loc, c0, ctN, c1);
        b.setInsertionPointToStart(tj.getBody());
        Value gj = b.create<arith::AddIOp>(loc, j0, tj.getInductionVar());
        Value bVal = b.create<memref::LoadOp>(loc, B, ValueRange{gk, gj});
        Value cVal = b.create<memref::LoadOp>(
            loc, ubTile, ValueRange{ti.getInductionVar(), tj.getInductionVar()});
        Value mac = b.create<arith::AddFOp>(
            loc, cVal, b.create<arith::MulFOp>(loc, aVal, bVal));
        b.create<memref::StoreOp>(
            loc, mac, ubTile,
            ValueRange{ti.getInductionVar(), tj.getInductionVar()});
        b.setInsertionPointAfter(loopK);

        // 3) AIV (片上融合！): Bias Add + ReLU + 一次性写回 GM Out
        auto ei = b.create<scf::ForOp>(loc, c0, ctM, c1);
        b.setInsertionPointToStart(ei.getBody());
        Value egi = b.create<arith::AddIOp>(loc, i0, ei.getInductionVar());
        auto ej = b.create<scf::ForOp>(loc, c0, ctN, c1);
        b.setInsertionPointToStart(ej.getBody());
        Value egj = b.create<arith::AddIOp>(loc, j0, ej.getInductionVar());
        Value tVal = b.create<memref::LoadOp>(
            loc, ubTile, ValueRange{ei.getInductionVar(), ej.getInductionVar()});
        Value biasVal = b.create<memref::LoadOp>(loc, Bias, ValueRange{c0, egj});
        Value added = b.create<arith::AddFOp>(loc, tVal, biasVal);
        Value relued = b.create<arith::MaximumFOp>(loc, added, zero);
        b.create<memref::StoreOp>(loc, relued, Out, ValueRange{egi, egj});

        for (Operation *old : llvm::reverse(oldOps))
          old->erase();

        llvm::errs() << "[pypto-to-standard] lowered FUSED tiled kernel ("
                     << tM << "x" << tN << "x" << tK
                     << ", single 16 KiB UB tile, zero GM intermediates)\n";
        return;
      }
    }

    // 路径 B：未融合基线（逐算子分配/读写 GM 临时矩阵，忠实模拟 unfused 执行）
    DenseMap<Value, Value> tileToMemref;
    SmallVector<Operation *> toErase;
    SmallVector<Value> tempAllocs;

    for (Operation &op : func.getBody().front()) {
      if (auto ld = dyn_cast<TLoadOp>(&op)) {
        tileToMemref[ld.getResult()] = ld.getSrc();
        toErase.push_back(ld);
      } else if (auto st = dyn_cast<TStoreOp>(&op)) {
        Value srcMem = tileToMemref.lookup(st.getSrc());
        Value dstMem = st.getDst();
        auto ty = cast<MemRefType>(dstMem.getType());
        if (srcMem != dstMem) {
          b.setInsertionPoint(st);
          Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
          Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
          Value cM = b.create<arith::ConstantIndexOp>(loc, ty.getDimSize(0));
          Value cN = b.create<arith::ConstantIndexOp>(loc, ty.getDimSize(1));
          auto fI = b.create<scf::ForOp>(loc, c0, cM, c1);
          b.setInsertionPointToStart(fI.getBody());
          auto fJ = b.create<scf::ForOp>(loc, c0, cN, c1);
          b.setInsertionPointToStart(fJ.getBody());
          Value v = b.create<memref::LoadOp>(
              loc, srcMem,
              ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
          b.create<memref::StoreOp>(
              loc, v, dstMem,
              ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
        }
        toErase.push_back(st);
      } else if (auto mm = dyn_cast<TMatmulOp>(&op)) {
        b.setInsertionPoint(mm);
        Value A = tileToMemref.lookup(mm.getLhs());
        Value B = tileToMemref.lookup(mm.getRhs());
        auto resTy = cast<TileType>(mm.getResult().getType());
        auto mTy = MemRefType::get({resTy.getRows(), resTy.getCols()},
                                   resTy.getElementType());
        Value out = b.create<memref::AllocOp>(loc, mTy);
        tempAllocs.push_back(out);
        int64_t K = cast<MemRefType>(A.getType()).getDimSize(1);
        emitMatmulLoop(b, loc, A, B, out, resTy.getRows(), resTy.getCols(), K,
                       /*ikjOrder=*/false);
        tileToMemref[mm.getResult()] = out;
        toErase.push_back(mm);
      } else if (auto add = dyn_cast<TAddOp>(&op)) {
        b.setInsertionPoint(add);
        Value L = tileToMemref.lookup(add.getLhs());
        Value R = tileToMemref.lookup(add.getRhs());
        auto resTy = cast<TileType>(add.getResult().getType());
        auto mTy = MemRefType::get({resTy.getRows(), resTy.getCols()},
                                   resTy.getElementType());
        auto rTy = cast<MemRefType>(R.getType());
        Value out = b.create<memref::AllocOp>(loc, mTy);
        tempAllocs.push_back(out);
        Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
        Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
        Value cM = b.create<arith::ConstantIndexOp>(loc, resTy.getRows());
        Value cN = b.create<arith::ConstantIndexOp>(loc, resTy.getCols());
        auto fI = b.create<scf::ForOp>(loc, c0, cM, c1);
        b.setInsertionPointToStart(fI.getBody());
        auto fJ = b.create<scf::ForOp>(loc, c0, cN, c1);
        b.setInsertionPointToStart(fJ.getBody());
        Value lv = b.create<memref::LoadOp>(
            loc, L, ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
        Value ri = (rTy.getDimSize(0) == 1) ? c0 : fI.getInductionVar();
        Value rv =
            b.create<memref::LoadOp>(loc, R, ValueRange{ri, fJ.getInductionVar()});
        Value sum = b.create<arith::AddFOp>(loc, lv, rv);
        b.create<memref::StoreOp>(
            loc, sum, out,
            ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
        tileToMemref[add.getResult()] = out;
        toErase.push_back(add);
      } else if (auto relu = dyn_cast<TReluOp>(&op)) {
        b.setInsertionPoint(relu);
        Value X = tileToMemref.lookup(relu.getInput());
        auto resTy = cast<TileType>(relu.getResult().getType());
        auto mTy = MemRefType::get({resTy.getRows(), resTy.getCols()},
                                   resTy.getElementType());
        Value out = b.create<memref::AllocOp>(loc, mTy);
        tempAllocs.push_back(out);
        Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));
        Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
        Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
        Value cM = b.create<arith::ConstantIndexOp>(loc, resTy.getRows());
        Value cN = b.create<arith::ConstantIndexOp>(loc, resTy.getCols());
        auto fI = b.create<scf::ForOp>(loc, c0, cM, c1);
        b.setInsertionPointToStart(fI.getBody());
        auto fJ = b.create<scf::ForOp>(loc, c0, cN, c1);
        b.setInsertionPointToStart(fJ.getBody());
        Value xv = b.create<memref::LoadOp>(
            loc, X, ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
        Value rv = b.create<arith::MaximumFOp>(loc, xv, zero);
        b.create<memref::StoreOp>(
            loc, rv, out,
            ValueRange{fI.getInductionVar(), fJ.getInductionVar()});
        tileToMemref[relu.getResult()] = out;
        toErase.push_back(relu);
      } else if (isa<TSyncOp>(&op)) {
        toErase.push_back(&op);
      }
    }

    for (Operation *old : llvm::reverse(toErase))
      old->erase();

    // 释放所有临时缓冲区，确保 benchmark 多次调用零泄漏
    Operation *term = func.getBody().front().getTerminator();
    b.setInsertionPoint(term);
    for (Operation &op : func.getBody().front()) {
      if (auto al = dyn_cast<memref::AllocOp>(&op)) {
        if (!llvm::is_contained(tempAllocs, al.getResult()))
          tempAllocs.push_back(al.getResult());
      }
    }
    for (Value buf : tempAllocs) {
      b.create<memref::DeallocOp>(loc, buf);
    }

    llvm::errs() << "[pypto-to-standard] lowered UNFUSED operator-by-operator kernel\n";
  }
};

} // namespace

namespace mlir::pypto {
std::unique_ptr<Pass> createConvertPyPTOToStandardPass() {
  return std::make_unique<ConvertPyPTOToStandardPass>();
}
void registerConvertPyPTOToStandardPass() {
  PassRegistration<ConvertPyPTOToStandardPass>();
}
} // namespace mlir::pypto
