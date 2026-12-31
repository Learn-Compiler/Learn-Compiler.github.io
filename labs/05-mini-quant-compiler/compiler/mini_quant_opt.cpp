#include "mlir/Dialect/Arith/IR/Arith.h"
#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/Linalg/IR/Linalg.h"
#include "mlir/Dialect/Quant/QuantOps.h"
#include "mlir/Dialect/Tensor/IR/Tensor.h"
#include "mlir/IR/DialectRegistry.h"
#include "mlir/Tools/mlir-opt/MlirOptMain.h"
#include "mlir/Transforms/Passes.h"

namespace mini_quant {
void registerInsertQuantQDQPass();
void registerLowerQuantToInt8LinalgPass();
} // namespace mini_quant

int main(int argc, char **argv) {
  mlir::DialectRegistry registry;
  registry.insert<mlir::func::FuncDialect, mlir::arith::ArithDialect,
                  mlir::tensor::TensorDialect, mlir::linalg::LinalgDialect,
                  mlir::quant::QuantizationDialect>();

  mini_quant::registerInsertQuantQDQPass();
  mini_quant::registerLowerQuantToInt8LinalgPass();
  mlir::registerCanonicalizerPass();

  return mlir::asMainReturnCode(
      mlir::MlirOptMain(argc, argv, "Mini MLIR Quantization Compiler\n", registry));
}
