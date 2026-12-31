#include "PyPTO/PyPTODialect.h"

#include "mlir/Dialect/Arith/IR/Arith.h"
#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/Linalg/IR/Linalg.h"
#include "mlir/Dialect/MemRef/IR/MemRef.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/ADT/DenseMap.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;
using namespace mlir::pypto;

namespace {

/// 升级后的真·自动降级 Pass：把 pypto 方言降级为高层 Linalg (zero hand-written scf.for!)
/// 后续的分块（Tiling）、循环重排（i-k-j）和循环生成全部交给 MLIR 官方 Transform Dialect + mlir-opt-19！
struct ConvertPyPTOToLinalgPass
    : public PassWrapper<ConvertPyPTOToLinalgPass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(ConvertPyPTOToLinalgPass)

  StringRef getArgument() const final { return "pypto-to-linalg"; }
  StringRef getDescription() const final {
    return "Lower pypto tile dialect to high-level linalg ops (tiling/loops delegated to MLIR)";
  }

  void getDependentDialects(DialectRegistry &registry) const override {
    registry.insert<arith::ArithDialect, memref::MemRefDialect,
                    linalg::LinalgDialect>();
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    Location loc = func.getLoc();
    OpBuilder b(func.getContext());

    DenseMap<Value, Value> tileToMemref;
    SmallVector<Operation *> toErase;
    SmallVector<Value> tempAllocs;

    // 预检是否为融合版（只有 1 个最终 tstore 写向函数参数 %Out）
    int64_t storeCount = 0;
    TStoreOp finalStore;
    func.walk([&](TStoreOp st) {
      storeCount++;
      finalStore = st;
    });
    bool isFused = (storeCount == 1 && finalStore);

    auto makeBiasReluGeneric = [&](OpBuilder &nb, Value mat, Value bias,
                                   Value out, bool withRelu) {
      auto d0 = nb.getAffineDimExpr(0);
      auto d1 = nb.getAffineDimExpr(1);
      auto idMap = AffineMap::get(2, 0, {d0, d1}, nb.getContext());
      auto c0 = nb.getAffineConstantExpr(0);
      auto biasMap = AffineMap::get(2, 0, {c0, d1}, nb.getContext());
      SmallVector<utils::IteratorType> iters{utils::IteratorType::parallel,
                                             utils::IteratorType::parallel};
      Value zero = nb.create<arith::ConstantOp>(loc, nb.getF32FloatAttr(0.0f));
      nb.create<linalg::GenericOp>(
          loc, ValueRange{mat, bias}, ValueRange{out},
          SmallVector<AffineMap>{idMap, biasMap, idMap}, iters,
          [&](OpBuilder &bb, Location nloc, ValueRange args) {
            Value sum = bb.create<arith::AddFOp>(nloc, args[0], args[1]);
            Value res = withRelu ? Value(bb.create<arith::MaximumFOp>(nloc, sum, zero)) : sum;
            bb.create<linalg::YieldOp>(nloc, res);
          });
    };

    // 融合快路径：pypto.tmatmul + pypto.tadd + pypto.trelu -> linalg.fill + linalg.matmul + fused linalg.generic(bias+relu)
    if (isFused) {
      Block &entry = func.getBody().front();
      TMatmulOp mmOp;
      TAddOp addOp;
      TReluOp reluOp;
      for (Operation &op : entry) {
        if (auto m = dyn_cast<TMatmulOp>(&op)) mmOp = m;
        if (auto a = dyn_cast<TAddOp>(&op)) addOp = a;
        if (auto r = dyn_cast<TReluOp>(&op)) reluOp = r;
      }
      if (mmOp && addOp && reluOp) {
        Value A = mmOp.getLhs().getDefiningOp<TLoadOp>().getSrc();
        Value B = mmOp.getRhs().getDefiningOp<TLoadOp>().getSrc();
        Value Bias = addOp.getRhs().getDefiningOp<TLoadOp>().getSrc();
        Value Out = finalStore.getDst();

        b.setInsertionPoint(finalStore);
        Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));
        b.create<linalg::FillOp>(loc, ValueRange{zero}, ValueRange{Out});
        b.create<linalg::MatmulOp>(loc, ValueRange{A, B}, ValueRange{Out});
        // 原地融合 bias + relu 直接在 %Out 上完成（零中间分配！）
        makeBiasReluGeneric(b, Out, Bias, Out, /*withRelu=*/true);

        for (Operation &op : entry) {
          if (isa<TLoadOp, TStoreOp, TMatmulOp, TAddOp, TReluOp, TSyncOp>(&op))
            toErase.push_back(&op);
        }
        for (Operation *old : llvm::reverse(toErase))
          old->erase();

        llvm::errs() << "[pypto-to-linalg] lowered FUSED pypto graph -> linalg.fill + linalg.matmul + fused linalg.generic(bias+relu) (zero scf.for!)\n";
        return;
      }
    }

    // 未融合路径：逐算子分配中间 memref 并生成独立 linalg.matmul / linalg.generic
    for (Operation &op : func.getBody().front()) {
      if (auto ld = dyn_cast<TLoadOp>(&op)) {
        tileToMemref[ld.getResult()] = ld.getSrc();
        toErase.push_back(ld);
      } else if (auto st = dyn_cast<TStoreOp>(&op)) {
        Value src = tileToMemref.lookup(st.getSrc());
        Value dst = st.getDst();
        if (src != dst) {
          b.setInsertionPoint(st);
          b.create<linalg::CopyOp>(loc, src, dst);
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
        Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));
        b.create<linalg::FillOp>(loc, ValueRange{zero}, ValueRange{out});
        b.create<linalg::MatmulOp>(loc, ValueRange{A, B}, ValueRange{out});
        tileToMemref[mm.getResult()] = out;
        toErase.push_back(mm);
      } else if (auto add = dyn_cast<TAddOp>(&op)) {
        b.setInsertionPoint(add);
        Value L = tileToMemref.lookup(add.getLhs());
        Value R = tileToMemref.lookup(add.getRhs());
        auto resTy = cast<TileType>(add.getResult().getType());
        auto mTy = MemRefType::get({resTy.getRows(), resTy.getCols()},
                                   resTy.getElementType());
        Value out = b.create<memref::AllocOp>(loc, mTy);
        tempAllocs.push_back(out);
        makeBiasReluGeneric(b, L, R, out, /*withRelu=*/false);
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
        auto id2 = b.getMultiDimIdentityMap(2);
        Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));
        b.create<linalg::GenericOp>(
            loc, ValueRange{X}, ValueRange{out},
            SmallVector<AffineMap>{id2, id2},
            SmallVector<utils::IteratorType>{utils::IteratorType::parallel,
                                             utils::IteratorType::parallel},
            [&](OpBuilder &bb, Location nloc, ValueRange args) {
              bb.create<linalg::YieldOp>(
                  nloc, ValueRange{bb.create<arith::MaximumFOp>(nloc, args[0], zero)});
            });
        tileToMemref[relu.getResult()] = out;
        toErase.push_back(relu);
      } else if (isa<TSyncOp>(&op)) {
        toErase.push_back(&op);
      }
    }

    for (Operation *old : llvm::reverse(toErase))
      old->erase();

    Operation *term = func.getBody().front().getTerminator();
    b.setInsertionPoint(term);
    for (Operation &op : func.getBody().front()) {
      if (auto al = dyn_cast<memref::AllocOp>(&op)) {
        if (!llvm::is_contained(tempAllocs, al.getResult()))
          tempAllocs.push_back(al.getResult());
      }
    }
    for (Value buf : tempAllocs)
      b.create<memref::DeallocOp>(loc, buf);

    llvm::errs() << "[pypto-to-linalg] lowered UNFUSED pypto graph -> separate linalg ops + GM copies\n";
  }
};

} // namespace

namespace mlir::pypto {
std::unique_ptr<Pass> createConvertPyPTOToLinalgPass() {
  return std::make_unique<ConvertPyPTOToLinalgPass>();
}
void registerConvertPyPTOToLinalgPass() {
  PassRegistration<ConvertPyPTOToLinalgPass>();
}
} // namespace mlir::pypto
