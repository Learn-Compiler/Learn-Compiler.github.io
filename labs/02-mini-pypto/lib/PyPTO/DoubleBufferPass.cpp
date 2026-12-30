#include "PyPTO/PyPTODialect.h"

#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;
using namespace mlir::pypto;

namespace {

/// 核心优化 Pass 3：Ping-Pong 双缓冲规划（Double Buffering）
/// 给 tile tload / tstore 标注 buffer_slot (0/1) 与流水阶段，
/// 并计算单缓冲 vs 双缓冲的片上 UB/L1 峰值容量（硬件教学模型）。
struct DoubleBufferPass
    : public PassWrapper<DoubleBufferPass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(DoubleBufferPass)

  StringRef getArgument() const final { return "pypto-double-buffer"; }
  StringRef getDescription() const final {
    return "Annotate Ping-Pong double-buffer slots and compute on-chip buffer footprint";
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    OpBuilder builder(func.getContext());

    int64_t slot = 0;
    int64_t singleTileBytes = 0;
    int64_t loadCount = 0;

    func.walk([&](Operation *op) {
      if (auto ld = dyn_cast<TLoadOp>(op)) {
        int64_t tm = ld.getTileM().value_or(64);
        int64_t tn = ld.getTileN().value_or(64);
        auto resTy = cast<TileType>(ld.getResult().getType());
        int64_t elemBytes =
            std::max<int64_t>(1, resTy.getElementType().getIntOrFloatBitWidth() / 8);
        singleTileBytes += std::min(tm, resTy.getRows()) *
                           std::min(tn, resTy.getCols()) * elemBytes;
        ld.setPingPongAttr(builder.getBoolAttr(true));
        ld.setBufferSlotAttr(builder.getI64IntegerAttr(slot % 2));
        ld.setPipelineStageAttr(
            builder.getStringAttr((slot % 2 == 0) ? "steady_ping" : "steady_pong"));
        slot++;
        loadCount++;
      } else if (auto st = dyn_cast<TStoreOp>(op)) {
        st.setPingPongAttr(builder.getBoolAttr(true));
        st.setBufferSlotAttr(builder.getI64IntegerAttr(0));
        st.setPipelineStageAttr(builder.getStringAttr("epilogue"));
      }
    });

    // Double buffer uses 2x the input tile buffers to overlap DMA load & compute
    int64_t doubleTileBytes = singleTileBytes * 2;
    func->setAttr("pypto.single_buf_bytes",
                  builder.getI64IntegerAttr(singleTileBytes));
    func->setAttr("pypto.double_buf_bytes",
                  builder.getI64IntegerAttr(doubleTileBytes));

    llvm::errs() << "[pypto-double-buffer] @" << func.getName()
                 << ": annotated " << loadCount
                 << " tload(s), single_buf=" << (singleTileBytes / 1024.0)
                 << " KiB, ping_pong_2x=" << (doubleTileBytes / 1024.0)
                 << " KiB\n";
  }
};

} // namespace

namespace mlir::pypto {
std::unique_ptr<Pass> createDoubleBufferPass() {
  return std::make_unique<DoubleBufferPass>();
}
void registerDoubleBufferPass() { PassRegistration<DoubleBufferPass>(); }
} // namespace mlir::pypto
