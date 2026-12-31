#include "mlir/Dialect/Arith/IR/Arith.h"
#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/Linalg/IR/Linalg.h"
#include "mlir/Dialect/Quant/QuantOps.h"
#include "mlir/Dialect/Quant/QuantTypes.h"
#include "mlir/Dialect/Tensor/IR/Tensor.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;

namespace {

/// 辅助：用纯粹的 linalg.generic 生成 FP32 -> INT8 对称量化（零手写 scf.for！）
static Value emitQuantizeLinalg(OpBuilder &b, Location loc, Value fpTensor,
                                double scale) {
  auto fpTy = cast<RankedTensorType>(fpTensor.getType());
  auto i8Ty = b.getI8Type();
  auto qTy = RankedTensorType::get(fpTy.getShape(), i8Ty);
  Value empty = b.create<tensor::EmptyOp>(loc, fpTy.getShape(), i8Ty);
  auto idMap = b.getMultiDimIdentityMap(fpTy.getRank());
  SmallVector<AffineMap> maps{idMap, idMap};
  SmallVector<utils::IteratorType> iters(fpTy.getRank(),
                                         utils::IteratorType::parallel);

  Value invScale = b.create<arith::ConstantOp>(
      loc, b.getF32FloatAttr(static_cast<float>(1.0 / scale)));
  Value cMin = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(-127.0f));
  Value cMax = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(127.0f));

  auto gen = b.create<linalg::GenericOp>(
      loc, TypeRange{qTy}, ValueRange{fpTensor}, ValueRange{empty}, maps, iters,
      [&](OpBuilder &nb, Location nloc, ValueRange args) {
        Value scaled = nb.create<arith::MulFOp>(nloc, args[0], invScale);
        Value rounded = nb.create<arith::MaximumFOp>(
            nloc, nb.create<arith::MinimumFOp>(nloc, scaled, cMax), cMin);
        Value i32v = nb.create<arith::FPToSIOp>(nloc, nb.getI32Type(), rounded);
        Value i8v = nb.create<arith::TruncIOp>(nloc, i8Ty, i32v);
        nb.create<linalg::YieldOp>(nloc, i8v);
      });
  return gen.getResult(0);
}

/// 真正的编译器 Pass 2：自动匹配 QDQ 模式并降级为 INT8 Linalg GEMM！
/// 输入：dcast(qcast(A)) x dcast(qcast(B)) 喂给 FP32 linalg.matmul
/// 输出：linalg.generic(i8 -> extsi i32 -> muli -> addi) + linalg.generic(sitofp * m_scale)
/// 全程零手写 scf.for，后续全部交给官方 --one-shot-bufferize --convert-linalg-to-loops！
struct LowerQuantToInt8LinalgPass
    : public PassWrapper<LowerQuantToInt8LinalgPass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(LowerQuantToInt8LinalgPass)

  StringRef getArgument() const final { return "lower-quant-to-int8-linalg"; }
  StringRef getDescription() const final {
    return "Rewrite QDQ-wrapped linalg.matmul into INT8->INT32 linalg.generic GEMM + rescale";
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    OpBuilder b(func.getContext());

    SmallVector<linalg::MatmulOp> matmuls;
    func.walk([&](linalg::MatmulOp mm) { matmuls.push_back(mm); });

    int loweredCount = 0;
    for (linalg::MatmulOp mm : matmuls) {
      auto lhsDQ = mm.getInputs()[0].getDefiningOp<quant::DequantizeCastOp>();
      auto rhsDQ = mm.getInputs()[1].getDefiningOp<quant::DequantizeCastOp>();
      if (!lhsDQ || !rhsDQ)
        continue;
      auto lhsQ = lhsDQ.getArg().getDefiningOp<quant::QuantizeCastOp>();
      auto rhsQ = rhsDQ.getArg().getDefiningOp<quant::QuantizeCastOp>();
      if (!lhsQ || !rhsQ)
        continue;

      auto lhsQTy = cast<RankedTensorType>(lhsQ.getResult().getType());
      auto rhsQTy = cast<RankedTensorType>(rhsQ.getResult().getType());
      auto lhsElem = cast<quant::UniformQuantizedType>(lhsQTy.getElementType());
      auto rhsElem = cast<quant::UniformQuantizedType>(rhsQTy.getElementType());

      Location loc = mm.getLoc();
      b.setInsertionPoint(mm);

      // 1) 发射高层 linalg.generic 量化 (FP32 -> i8)
      Value lhsI8 = emitQuantizeLinalg(b, loc, lhsQ.getArg(), lhsElem.getScale());
      Value rhsI8 = emitQuantizeLinalg(b, loc, rhsQ.getArg(), rhsElem.getScale());

      // 2) 创建 i32 累加缓冲并清零
      auto outFpTy = cast<RankedTensorType>(mm.getResult(0).getType());
      auto i32Ty = b.getI32Type();
      auto outI32Ty = RankedTensorType::get(outFpTy.getShape(), i32Ty);
      Value emptyI32 = b.create<tensor::EmptyOp>(loc, outFpTy.getShape(), i32Ty);
      Value izero = b.create<arith::ConstantOp>(loc, b.getI32IntegerAttr(0));
      Value zeroI32 = b.create<linalg::FillOp>(loc, ValueRange{izero}, ValueRange{emptyI32}).getResult(0);

      // 3) i8 x i8 -> i32 累加 linalg.generic (d0=M, d1=N, d2=K)
      auto d0 = b.getAffineDimExpr(0);
      auto d1 = b.getAffineDimExpr(1);
      auto d2 = b.getAffineDimExpr(2);
      auto lhsMap = AffineMap::get(3, 0, {d0, d2}, b.getContext());
      auto rhsMap = AffineMap::get(3, 0, {d2, d1}, b.getContext());
      auto outMap = AffineMap::get(3, 0, {d0, d1}, b.getContext());
      SmallVector<utils::IteratorType> mmIters{
          utils::IteratorType::parallel,
          utils::IteratorType::parallel,
          utils::IteratorType::reduction};

      auto i8Gemm = b.create<linalg::GenericOp>(
          loc, TypeRange{outI32Ty}, ValueRange{lhsI8, rhsI8}, ValueRange{zeroI32},
          SmallVector<AffineMap>{lhsMap, rhsMap, outMap}, mmIters,
          [&](OpBuilder &nb, Location nloc, ValueRange args) {
            Value x32 = nb.create<arith::ExtSIOp>(nloc, i32Ty, args[0]);
            Value w32 = nb.create<arith::ExtSIOp>(nloc, i32Ty, args[1]);
            Value prod = nb.create<arith::MulIOp>(nloc, x32, w32);
            Value sum = nb.create<arith::AddIOp>(nloc, args[2], prod);
            nb.create<linalg::YieldOp>(nloc, sum);
          });

      // 4) 自动反量化 rescale: i32 -> f32 * (s_lhs * s_rhs)
      float combinedScale = static_cast<float>(lhsElem.getScale() * rhsElem.getScale());
      Value mScale = b.create<arith::ConstantOp>(loc, b.getF32FloatAttr(combinedScale));
      Value emptyFp = b.create<tensor::EmptyOp>(loc, outFpTy.getShape(), b.getF32Type());
      auto id2 = b.getMultiDimIdentityMap(2);
      auto deq = b.create<linalg::GenericOp>(
          loc, TypeRange{outFpTy}, ValueRange{i8Gemm.getResult(0)}, ValueRange{emptyFp},
          SmallVector<AffineMap>{id2, id2},
          SmallVector<utils::IteratorType>{utils::IteratorType::parallel, utils::IteratorType::parallel},
          [&](OpBuilder &nb, Location nloc, ValueRange args) {
            Value f = nb.create<arith::SIToFPOp>(nloc, nb.getF32Type(), args[0]);
            Value r = nb.create<arith::MulFOp>(nloc, f, mScale);
            nb.create<linalg::YieldOp>(nloc, r);
          });

      // 5) RAUW 替换原 FP32 linalg.matmul 并清理 dead quant ops
      mm.getResult(0).replaceAllUsesWith(deq.getResult(0));
      mm.erase();
      if (lhsDQ.use_empty()) lhsDQ.erase();
      if (rhsDQ.use_empty()) rhsDQ.erase();
      if (lhsQ.use_empty()) lhsQ.erase();
      if (rhsQ.use_empty()) rhsQ.erase();
      loweredCount++;
    }

    llvm::errs() << "[lower-quant-to-int8-linalg] @" << func.getName()
                 << ": automatically lowered " << loweredCount
                 << " QDQ linalg.matmul(s) to i8->i32 linalg.generic + rescale\n";
  }
};

} // namespace

namespace mini_quant {
void registerLowerQuantToInt8LinalgPass() {
  PassRegistration<LowerQuantToInt8LinalgPass>();
}
} // namespace mini_quant
