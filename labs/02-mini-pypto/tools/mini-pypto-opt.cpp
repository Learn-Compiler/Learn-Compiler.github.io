#include "PyPTO/PyPTODialect.h"
#include "PyPTO/PyPTOPasses.h"

#include "mlir/Dialect/Arith/IR/Arith.h"
#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/Linalg/IR/Linalg.h"
#include "mlir/Dialect/MemRef/IR/MemRef.h"
#include "mlir/Dialect/SCF/IR/SCF.h"
#include "mlir/IR/DialectRegistry.h"
#include "mlir/Tools/mlir-opt/MlirOptMain.h"
#include "mlir/Transforms/Passes.h"

namespace mlir::pypto {
void registerTileFusionPass();
void registerCoreSchedulePass();
void registerDoubleBufferPass();
void registerConvertPyPTOToLinalgPass();

void registerPyPTOPasses() {
  registerTileFusionPass();
  registerCoreSchedulePass();
  registerDoubleBufferPass();
  registerConvertPyPTOToLinalgPass();
}
} // namespace mlir::pypto

int main(int argc, char **argv) {
  mlir::DialectRegistry registry;
  registry.insert<mlir::pypto::PyPTODialect, mlir::func::FuncDialect,
                  mlir::arith::ArithDialect, mlir::memref::MemRefDialect,
                  mlir::scf::SCFDialect, mlir::linalg::LinalgDialect>();

  mlir::pypto::registerPyPTOPasses();
  mlir::registerCanonicalizerPass();

  return mlir::asMainReturnCode(
      mlir::MlirOptMain(argc, argv, "Mini PyPTO Optimizer & Lowering Driver\n",
                        registry));
}
