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

static RankedTensorType makeUniformQuantTensorType(RankedTensorType origTy,
                                                   double scale) {
  auto i8 = IntegerType::get(origTy.getContext(), 8);
  auto qElem = quant::UniformQuantizedType::get(
      quant::QuantizationFlags::Signed, i8, origTy.getElementType(), scale,
      /*zeroPoint=*/0, /*storageTypeMin=*/-127, /*storageTypeMax=*/127);
  return RankedTensorType::get(origTy.getShape(), qElem);
}

/// 真正的编译器 Pass 1：向纯粹的 FP32 Linalg IR 自动插入官方 MLIR `quant` 方言 QDQ 节点！
/// 将每个 linalg.matmul 的操作数包裹为：
///   %q = quant.qcast %x : tensor<...xf32> to tensor<...x!quant.uniform<i8:f32, scale>>
///   %d = quant.dcast %q : tensor<...x!quant.uniform<i8:f32, scale>> to tensor<...xf32>
struct InsertQuantQDQPass
    : public PassWrapper<InsertQuantQDQPass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(InsertQuantQDQPass)

  InsertQuantQDQPass() = default;
  InsertQuantQDQPass(const InsertQuantQDQPass &other) : PassWrapper(other) {}

  Option<double> sX{*this, "s-x", llvm::cl::desc("Input X scale"),
                    llvm::cl::init(0.031590)};
  Option<double> sW1{*this, "s-w1", llvm::cl::desc("Weight W1 scale"),
                     llvm::cl::init(0.000696)};
  Option<double> sAct1{*this, "s-act1", llvm::cl::desc("Layer1 activation scale"),
                       llvm::cl::init(0.017952)};
  Option<double> sW2{*this, "s-w2", llvm::cl::desc("Weight W2 scale"),
                     llvm::cl::init(0.000492)};

  StringRef getArgument() const final { return "insert-quant-qdq"; }
  StringRef getDescription() const final {
    return "Automatically insert MLIR quant dialect QDQ (qcast/dcast) around FP32 linalg.matmul";
  }

  void getDependentDialects(DialectRegistry &registry) const override {
    registry.insert<quant::QuantizationDialect>();
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    OpBuilder b(func.getContext());

    SmallVector<linalg::MatmulOp> matmuls;
    func.walk([&](linalg::MatmulOp mm) { matmuls.push_back(mm); });

    int qdqCount = 0;
    for (size_t idx = 0; idx < matmuls.size(); ++idx) {
      linalg::MatmulOp mm = matmuls[idx];
      double lhsScale = (idx == 0) ? sX.getValue() : sAct1.getValue();
      double rhsScale = (idx == 0) ? sW1.getValue() : sW2.getValue();

      b.setInsertionPoint(mm);
      auto insertQDQ = [&](Value v, double scale) -> Value {
        auto ty = cast<RankedTensorType>(v.getType());
        auto qTy = makeUniformQuantTensorType(ty, scale);
        Value q = b.create<quant::QuantizeCastOp>(mm.getLoc(), qTy, v);
        Value d = b.create<quant::DequantizeCastOp>(mm.getLoc(), ty, q);
        qdqCount++;
        return d;
      };

      Value lhsDQ = insertQDQ(mm.getInputs()[0], lhsScale);
      Value rhsDQ = insertQDQ(mm.getInputs()[1], rhsScale);
      mm.setOperand(0, lhsDQ);
      mm.setOperand(1, rhsDQ);
    }

    func->setAttr("mini_quant.qdq_pairs", b.getI64IntegerAttr(qdqCount));
    llvm::errs() << "[insert-quant-qdq] @" << func.getName()
                 << ": inserted " << qdqCount
                 << " quant.qcast/dcast pair(s) around " << matmuls.size()
                 << " linalg.matmul op(s)\n";
  }
};

} // namespace

namespace mini_quant {
void registerInsertQuantQDQPass() { PassRegistration<InsertQuantQDQPass>(); }
} // namespace mini_quant
