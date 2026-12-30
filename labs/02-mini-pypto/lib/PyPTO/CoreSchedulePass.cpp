#include "PyPTO/PyPTODialect.h"

#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/MemRef/IR/MemRef.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;
using namespace mlir::pypto;

namespace {

int64_t calcBytes(MemRefType ty) {
  if (!ty || !ty.hasStaticShape())
    return 0;
  return ty.getNumElements() *
         std::max<int64_t>(1, ty.getElementTypeBitWidth() / 8);
}

/// 核心优化 Pass 2：AIC / AIV 异构核调度与最小跨核同步插入
/// 体现华为昇腾 DaVinci 架构核心思想：
/// - tmatmul -> AIC (Cube 单元)
/// - tadd / trelu -> AIV (Vector 单元)
/// - 仅在真正发生 core 切换（如 AIC -> AIV）的边界插入 pypto.tsync！
/// 同时输出算术强度 (FLOPs / GM Byte) 诊断报告。
struct CoreSchedulePass
    : public PassWrapper<CoreSchedulePass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(CoreSchedulePass)

  StringRef getArgument() const final { return "pypto-core-schedule"; }
  StringRef getDescription() const final {
    return "Assign AIC/AIV cores, insert minimal tsync barriers, and report arithmetic intensity";
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    OpBuilder builder(func.getContext());

    int64_t aicOps = 0, aivOps = 0, syncCount = 0;
    int64_t gmReadBytes = 0, gmWriteBytes = 0;
    int64_t totalFlops = 0;

    // 1) 为每个计算算子标记所属异构核心
    func.walk([&](Operation *op) {
      if (auto mm = dyn_cast<TMatmulOp>(op)) {
        mm.setCoreAttr(builder.getStringAttr("aic"));
        aicOps++;
        auto lhs = cast<TileType>(mm.getLhs().getType());
        auto rhs = cast<TileType>(mm.getRhs().getType());
        // 2 * M * N * K FLOPs
        totalFlops += 2 * lhs.getRows() * rhs.getCols() * lhs.getCols();
      } else if (auto add = dyn_cast<TAddOp>(op)) {
        add.setCoreAttr(builder.getStringAttr("aiv"));
        aivOps++;
        auto res = cast<TileType>(add.getResult().getType());
        totalFlops += res.getRows() * res.getCols();
      } else if (auto relu = dyn_cast<TReluOp>(op)) {
        relu.setCoreAttr(builder.getStringAttr("aiv"));
        aivOps++;
        auto res = cast<TileType>(relu.getResult().getType());
        totalFlops += res.getRows() * res.getCols();
      } else if (auto ld = dyn_cast<TLoadOp>(op)) {
        gmReadBytes += calcBytes(cast<MemRefType>(ld.getSrc().getType()));
      } else if (auto st = dyn_cast<TStoreOp>(op)) {
        gmWriteBytes += calcBytes(cast<MemRefType>(st.getDst().getType()));
      }
    });

    // 2) 仅在核心切换边界插入最小 pypto.tsync
    auto getCore = [](Operation *op) -> StringRef {
      if (!op)
        return "";
      if (auto attr = op->getAttrOfType<StringAttr>("core"))
        return attr.getValue();
      return "";
    };

    Block &entry = func.getBody().front();
    SmallVector<Operation *> ops;
    for (Operation &op : entry)
      ops.push_back(&op);

    for (Operation *op : ops) {
      StringRef myCore = getCore(op);
      if (myCore.empty())
        continue;
      bool needSync = false;
      StringRef fromCore;
      for (Value v : op->getOperands()) {
        Operation *def = v.getDefiningOp();
        StringRef defCore = getCore(def);
        if (!defCore.empty() && defCore != myCore) {
          needSync = true;
          fromCore = defCore;
          break;
        }
      }
      if (needSync) {
        builder.setInsertionPoint(op);
        builder.create<TSyncOp>(
            op->getLoc(), builder.getStringAttr(fromCore),
            builder.getStringAttr(myCore),
            builder.getI64IntegerAttr(syncCount));
        syncCount++;
      }
    }

    int64_t totalGmBytes = gmReadBytes + gmWriteBytes;
    double arithIntensity =
        totalGmBytes > 0 ? static_cast<double>(totalFlops) / totalGmBytes : 0.0;

    func->setAttr("pypto.aic_ops", builder.getI64IntegerAttr(aicOps));
    func->setAttr("pypto.aiv_ops", builder.getI64IntegerAttr(aivOps));
    func->setAttr("pypto.tsync_count", builder.getI64IntegerAttr(syncCount));
    func->setAttr("pypto.gm_bytes", builder.getI64IntegerAttr(totalGmBytes));
    func->setAttr("pypto.total_flops", builder.getI64IntegerAttr(totalFlops));

    llvm::errs() << "[pypto-core-schedule] @" << func.getName()
                 << ": AIC=" << aicOps << ", AIV=" << aivOps
                 << ", tsync=" << syncCount
                 << ", GM=" << (totalGmBytes / 1024.0) << " KiB"
                 << " (R=" << (gmReadBytes / 1024.0)
                 << ", W=" << (gmWriteBytes / 1024.0) << ")"
                 << ", FLOPs=" << (totalFlops / 1e6) << "M"
                 << ", AI=" << arithIntensity << " FLOPs/Byte\n";
  }
};

} // namespace

namespace mlir::pypto {
std::unique_ptr<Pass> createCoreSchedulePass() {
  return std::make_unique<CoreSchedulePass>();
}
void registerCoreSchedulePass() { PassRegistration<CoreSchedulePass>(); }
} // namespace mlir::pypto
