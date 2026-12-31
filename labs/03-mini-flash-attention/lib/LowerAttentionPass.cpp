#include "Flash/FlashDialect.h"

#include "mlir/Dialect/Arith/IR/Arith.h"
#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/Math/IR/Math.h"
#include "mlir/Dialect/MemRef/IR/MemRef.h"
#include "mlir/Dialect/SCF/IR/SCF.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;
using namespace mlir::flash;

namespace {

/// C++ Pass 1：自动将高层 flash.attention 降级为 Naive Attention（物化 SxS 中间缓冲）
struct LowerAttentionNaivePass
    : public PassWrapper<LowerAttentionNaivePass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(LowerAttentionNaivePass)

  StringRef getArgument() const final { return "lower-attention-naive"; }
  StringRef getDescription() const final {
    return "Automatically lower flash.attention to Naive O(S^2) attention";
  }

  void getDependentDialects(DialectRegistry &r) const override {
    r.insert<arith::ArithDialect, memref::MemRefDialect, scf::SCFDialect,
             math::MathDialect>();
  }

  void runOnOperation() override {
    SmallVector<AttentionOp> ops;
    getOperation().walk([&](AttentionOp op) { ops.push_back(op); });
    OpBuilder b(getOperation().getContext());

    for (AttentionOp op : ops) {
      Location loc = op.getLoc();
      b.setInsertionPoint(op);
      Value Q = op.getQuery(), K = op.getKey(), V = op.getValue(),
            O = op.getOutput();
      auto qTy = cast<MemRefType>(Q.getType());
      int64_t S = qTy.getDimSize(0), D = qTy.getDimSize(1);
      auto f32 = b.getF32Type();
      auto ssTy = MemRefType::get({S, S}, f32);

      Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
      Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
      Value cS = b.create<arith::ConstantIndexOp>(loc, S);
      Value cD = b.create<arith::ConstantIndexOp>(loc, D);
      Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));
      Value negInf = b.create<arith::ConstantOp>(
          loc, b.getF32FloatAttr(-3.40282347e+38f));
      Value scale = b.create<arith::ConstantOp>(loc, op.getScaleAttr());

      Value scores = b.create<memref::AllocOp>(loc, ssTy);
      Value probs = b.create<memref::AllocOp>(loc, ssTy);

      // 1) scores = (Q @ K^T) * scale
      auto sI = b.create<scf::ForOp>(loc, c0, cS, c1);
      b.setInsertionPointToStart(sI.getBody());
      auto sJ = b.create<scf::ForOp>(loc, c0, cS, c1);
      b.setInsertionPointToStart(sJ.getBody());
      auto dot = b.create<scf::ForOp>(
          loc, c0, cD, c1, ValueRange{zero},
          [&](OpBuilder &nb, Location nloc, Value d, ValueRange args) {
            Value qv = nb.create<memref::LoadOp>(nloc, Q, ValueRange{sI.getInductionVar(), d});
            Value kv = nb.create<memref::LoadOp>(nloc, K, ValueRange{sJ.getInductionVar(), d});
            Value ns = nb.create<arith::AddFOp>(nloc, args[0], nb.create<arith::MulFOp>(nloc, qv, kv));
            nb.create<scf::YieldOp>(nloc, ValueRange{ns});
          });
      b.create<memref::StoreOp>(loc, b.create<arith::MulFOp>(loc, dot.getResult(0), scale),
                                scores, ValueRange{sI.getInductionVar(), sJ.getInductionVar()});
      b.setInsertionPointAfter(sI);

      // 2) Safe Softmax (3 passes per row)
      auto rI = b.create<scf::ForOp>(loc, c0, cS, c1);
      b.setInsertionPointToStart(rI.getBody());
      auto rMax = b.create<scf::ForOp>(
          loc, c0, cS, c1, ValueRange{negInf},
          [&](OpBuilder &nb, Location nloc, Value j, ValueRange args) {
            Value sv = nb.create<memref::LoadOp>(nloc, scores, ValueRange{rI.getInductionVar(), j});
            Value nm = nb.create<arith::MaximumFOp>(nloc, args[0], sv);
            nb.create<scf::YieldOp>(nloc, ValueRange{nm});
          });
      auto rSum = b.create<scf::ForOp>(
          loc, c0, cS, c1, ValueRange{zero},
          [&](OpBuilder &nb, Location nloc, Value j, ValueRange args) {
            Value sv = nb.create<memref::LoadOp>(nloc, scores, ValueRange{rI.getInductionVar(), j});
            Value e = nb.create<math::ExpOp>(nloc, nb.create<arith::SubFOp>(nloc, sv, rMax.getResult(0)));
            nb.create<memref::StoreOp>(nloc, e, probs, ValueRange{rI.getInductionVar(), j});
            Value ne = nb.create<arith::AddFOp>(nloc, args[0], e);
            nb.create<scf::YieldOp>(nloc, ValueRange{ne});
          });
      auto rNorm = b.create<scf::ForOp>(loc, c0, cS, c1);
      b.setInsertionPointToStart(rNorm.getBody());
      Value e = b.create<memref::LoadOp>(loc, probs, ValueRange{rI.getInductionVar(), rNorm.getInductionVar()});
      b.create<memref::StoreOp>(loc, b.create<arith::DivFOp>(loc, e, rSum.getResult(0)),
                                probs, ValueRange{rI.getInductionVar(), rNorm.getInductionVar()});
      b.setInsertionPointAfter(rI);

      // 3) O = probs @ V
      auto oI = b.create<scf::ForOp>(loc, c0, cS, c1);
      b.setInsertionPointToStart(oI.getBody());
      auto oD = b.create<scf::ForOp>(loc, c0, cD, c1);
      b.setInsertionPointToStart(oD.getBody());
      auto pv = b.create<scf::ForOp>(
          loc, c0, cS, c1, ValueRange{zero},
          [&](OpBuilder &nb, Location nloc, Value j, ValueRange args) {
            Value p = nb.create<memref::LoadOp>(nloc, probs, ValueRange{oI.getInductionVar(), j});
            Value v = nb.create<memref::LoadOp>(nloc, V, ValueRange{j, oD.getInductionVar()});
            Value ns = nb.create<arith::AddFOp>(nloc, args[0], nb.create<arith::MulFOp>(nloc, p, v));
            nb.create<scf::YieldOp>(nloc, ValueRange{ns});
          });
      b.create<memref::StoreOp>(loc, pv.getResult(0), O, ValueRange{oI.getInductionVar(), oD.getInductionVar()});
      b.setInsertionPointAfter(oI);

      b.create<memref::DeallocOp>(loc, scores);
      b.create<memref::DeallocOp>(loc, probs);
      op.erase();
      llvm::errs() << "[lower-attention-naive] lowered flash.attention (" << S
                   << "x" << D << ") -> O(S^2) = " << (2 * S * S * 4 / 1024.0)
                   << " KiB temp buffers\n";
    }
  }
};

/// C++ Pass 2：自动将同一个高层 flash.attention 降级为分块 Online Softmax (FlashAttention)!
struct LowerAttentionFlashPass
    : public PassWrapper<LowerAttentionFlashPass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(LowerAttentionFlashPass)

  StringRef getArgument() const final { return "lower-attention-flash"; }
  StringRef getDescription() const final {
    return "Automatically lower flash.attention to tiled Online Softmax FlashAttention";
  }

  void getDependentDialects(DialectRegistry &r) const override {
    r.insert<arith::ArithDialect, memref::MemRefDialect, scf::SCFDialect,
             math::MathDialect>();
  }

  void runOnOperation() override {
    SmallVector<AttentionOp> ops;
    getOperation().walk([&](AttentionOp op) { ops.push_back(op); });
    OpBuilder b(getOperation().getContext());

    for (AttentionOp op : ops) {
      Location loc = op.getLoc();
      b.setInsertionPoint(op);
      Value Q = op.getQuery(), K = op.getKey(), V = op.getValue(),
            O = op.getOutput();
      auto qTy = cast<MemRefType>(Q.getType());
      int64_t S = qTy.getDimSize(0), D = qTy.getDimSize(1);
      int64_t Br = op.getBr(), Bc = op.getBc();
      auto f32 = b.getF32Type();

      Value c0 = b.create<arith::ConstantIndexOp>(loc, 0);
      Value c1 = b.create<arith::ConstantIndexOp>(loc, 1);
      Value cS = b.create<arith::ConstantIndexOp>(loc, S);
      Value cD = b.create<arith::ConstantIndexOp>(loc, D);
      Value cBr = b.create<arith::ConstantIndexOp>(loc, Br);
      Value cBc = b.create<arith::ConstantIndexOp>(loc, Bc);
      Value zero = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(0.0f));
      Value negInf = b.create<arith::ConstantOp>(
          loc, b.getF32FloatAttr(-3.40282347e+38f));
      Value scale = b.create<arith::ConstantOp>(loc, op.getScaleAttr());

      Value sTile = b.create<memref::AllocaOp>(loc, MemRefType::get({Br, Bc}, f32));
      Value mVec = b.create<memref::AllocaOp>(loc, MemRefType::get({Br}, f32));
      Value lVec = b.create<memref::AllocaOp>(loc, MemRefType::get({Br}, f32));
      Value oTile = b.create<memref::AllocaOp>(loc, MemRefType::get({Br, D}, f32));

      auto loopI0 = b.create<scf::ForOp>(loc, c0, cS, cBr);
      b.setInsertionPointToStart(loopI0.getBody());
      Value i0 = loopI0.getInductionVar();

      // Init state
      auto initR = b.create<scf::ForOp>(loc, c0, cBr, c1);
      b.setInsertionPointToStart(initR.getBody());
      Value ir = initR.getInductionVar();
      b.create<memref::StoreOp>(loc, negInf, mVec, ValueRange{ir});
      b.create<memref::StoreOp>(loc, zero, lVec, ValueRange{ir});
      auto initD = b.create<scf::ForOp>(loc, c0, cD, c1);
      b.setInsertionPointToStart(initD.getBody());
      b.create<memref::StoreOp>(loc, zero, oTile, ValueRange{ir, initD.getInductionVar()});
      b.setInsertionPointAfter(initR);

      // Stream over K/V tiles
      auto loopJ0 = b.create<scf::ForOp>(loc, c0, cS, cBc);
      b.setInsertionPointToStart(loopJ0.getBody());
      Value j0 = loopJ0.getInductionVar();

      // 1) sTile = (Q_i @ K_j^T) * scale
      auto sr = b.create<scf::ForOp>(loc, c0, cBr, c1);
      b.setInsertionPointToStart(sr.getBody());
      Value gi = b.create<arith::AddIOp>(loc, i0, sr.getInductionVar());
      auto sc = b.create<scf::ForOp>(loc, c0, cBc, c1);
      b.setInsertionPointToStart(sc.getBody());
      Value gj = b.create<arith::AddIOp>(loc, j0, sc.getInductionVar());
      auto dot = b.create<scf::ForOp>(
          loc, c0, cD, c1, ValueRange{zero},
          [&](OpBuilder &nb, Location nloc, Value d, ValueRange args) {
            Value qv = nb.create<memref::LoadOp>(nloc, Q, ValueRange{gi, d});
            Value kv = nb.create<memref::LoadOp>(nloc, K, ValueRange{gj, d});
            Value ns = nb.create<arith::AddFOp>(nloc, args[0], nb.create<arith::MulFOp>(nloc, qv, kv));
            nb.create<scf::YieldOp>(nloc, ValueRange{ns});
          });
      b.create<memref::StoreOp>(loc, b.create<arith::MulFOp>(loc, dot.getResult(0), scale),
                                sTile, ValueRange{sr.getInductionVar(), sc.getInductionVar()});
      b.setInsertionPointAfter(sr);

      // 2) Online Softmax update
      auto ur = b.create<scf::ForOp>(loc, c0, cBr, c1);
      b.setInsertionPointToStart(ur.getBody());
      Value r = ur.getInductionVar();
      Value mOld = b.create<memref::LoadOp>(loc, mVec, ValueRange{r});
      Value lOld = b.create<memref::LoadOp>(loc, lVec, ValueRange{r});
      auto mNewOp = b.create<scf::ForOp>(
          loc, c0, cBc, c1, ValueRange{mOld},
          [&](OpBuilder &nb, Location nloc, Value c, ValueRange args) {
            Value sv = nb.create<memref::LoadOp>(nloc, sTile, ValueRange{r, c});
            Value nm = nb.create<arith::MaximumFOp>(nloc, args[0], sv);
            nb.create<scf::YieldOp>(nloc, ValueRange{nm});
          });
      Value mNew = mNewOp.getResult(0);
      Value alpha = b.create<math::ExpOp>(loc, b.create<arith::SubFOp>(loc, mOld, mNew));
      auto lIjOp = b.create<scf::ForOp>(
          loc, c0, cBc, c1, ValueRange{zero},
          [&](OpBuilder &nb, Location nloc, Value c, ValueRange args) {
            Value sv = nb.create<memref::LoadOp>(nloc, sTile, ValueRange{r, c});
            Value p = nb.create<math::ExpOp>(nloc, nb.create<arith::SubFOp>(nloc, sv, mNew));
            nb.create<memref::StoreOp>(nloc, p, sTile, ValueRange{r, c});
            Value np = nb.create<arith::AddFOp>(nloc, args[0], p);
            nb.create<scf::YieldOp>(nloc, ValueRange{np});
          });
      Value lNew = b.create<arith::AddFOp>(loc, b.create<arith::MulFOp>(loc, lOld, alpha), lIjOp.getResult(0));
      b.create<memref::StoreOp>(loc, mNew, mVec, ValueRange{r});
      b.create<memref::StoreOp>(loc, lNew, lVec, ValueRange{r});

      auto od = b.create<scf::ForOp>(loc, c0, cD, c1);
      b.setInsertionPointToStart(od.getBody());
      Value d = od.getInductionVar();
      Value oRescaled = b.create<arith::MulFOp>(
          loc, b.create<memref::LoadOp>(loc, oTile, ValueRange{r, d}), alpha);
      auto oAcc = b.create<scf::ForOp>(
          loc, c0, cBc, c1, ValueRange{oRescaled},
          [&](OpBuilder &nb, Location nloc, Value c, ValueRange args) {
            Value gcj = nb.create<arith::AddIOp>(nloc, j0, c);
            Value p = nb.create<memref::LoadOp>(nloc, sTile, ValueRange{r, c});
            Value v = nb.create<memref::LoadOp>(nloc, V, ValueRange{gcj, d});
            Value ns = nb.create<arith::AddFOp>(nloc, args[0], nb.create<arith::MulFOp>(nloc, p, v));
            nb.create<scf::YieldOp>(nloc, ValueRange{ns});
          });
      b.create<memref::StoreOp>(loc, oAcc.getResult(0), oTile, ValueRange{r, d});
      b.setInsertionPointAfter(loopJ0);

      // 3) Final normalize & store once to GM Out
      auto nr = b.create<scf::ForOp>(loc, c0, cBr, c1);
      b.setInsertionPointToStart(nr.getBody());
      Value nri = nr.getInductionVar();
      Value ngi = b.create<arith::AddIOp>(loc, i0, nri);
      Value denom = b.create<memref::LoadOp>(loc, lVec, ValueRange{nri});
      auto nd = b.create<scf::ForOp>(loc, c0, cD, c1);
      b.setInsertionPointToStart(nd.getBody());
      Value ov = b.create<memref::LoadOp>(loc, oTile, ValueRange{nri, nd.getInductionVar()});
      b.create<memref::StoreOp>(loc, b.create<arith::DivFOp>(loc, ov, denom),
                                O, ValueRange{ngi, nd.getInductionVar()});

      op.erase();
      double kib = ((Br * Bc + 2 * Br + Br * D) * 4) / 1024.0;
      llvm::errs() << "[lower-attention-flash] lowered flash.attention (" << S
                   << "x" << D << ", Br=" << Br << ", Bc=" << Bc
                   << ") -> on-chip tile = " << kib << " KiB\n";
    }
  }
};

} // namespace

namespace mlir::flash {
void registerFlashPasses() {
  PassRegistration<LowerAttentionNaivePass>();
  PassRegistration<LowerAttentionFlashPass>();
}
} // namespace mlir::flash
