#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/ADT/StringMap.h"
#include "llvm/Support/raw_ostream.h"

namespace {

/// 极简自定义 MLIR Pass：
/// 1) 遍历函数体统计各算子出现次数（直接复用 L4 的 walk() 与 L3 的 StringMap）
/// 2) 把统计结果作为 Attribute 写回 func.func，并打印诊断摘要
struct MiniModelSummaryPass
    : public mlir::PassWrapper<MiniModelSummaryPass,
                               mlir::OperationPass<mlir::func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(MiniModelSummaryPass)

  llvm::StringRef getArgument() const final { return "mini-model-summary"; }
  llvm::StringRef getDescription() const final {
    return "Count ops inside func.func and attach mini_modelc metadata attributes";
  }

  void runOnOperation() override {
    mlir::func::FuncOp func = getOperation();
    llvm::StringMap<int64_t> counts;
    int64_t totalOps = 0;
    int64_t matmulOps = 0;

    func.walk([&](mlir::Operation *op) {
      if (op == func.getOperation())
        return;
      llvm::StringRef name = op->getName().getStringRef();
      counts[name]++;
      totalOps++;
      if (name == "tosa.matmul")
        matmulOps++;
    });

    mlir::OpBuilder builder(func.getContext());
    func->setAttr("mini_modelc.compiler", builder.getStringAttr("mini-modelc"));
    func->setAttr("mini_modelc.op_count", builder.getI64IntegerAttr(totalOps));
    func->setAttr("mini_modelc.matmul_count",
                  builder.getI64IntegerAttr(matmulOps));

    llvm::errs() << "[mini-modelc-opt] @" << func.getName()
                 << ": total_ops=" << totalOps << ", matmul=" << matmulOps
                 << "\n";
    for (const auto &kv : counts) {
      llvm::errs() << "  - " << kv.first() << ": " << kv.second << "\n";
    }
  }
};

} // namespace

namespace mini_modelc {

std::unique_ptr<mlir::Pass> createMiniModelSummaryPass() {
  return std::make_unique<MiniModelSummaryPass>();
}

void registerMiniModelPasses() {
  mlir::PassRegistration<MiniModelSummaryPass>();
}

} // namespace mini_modelc
