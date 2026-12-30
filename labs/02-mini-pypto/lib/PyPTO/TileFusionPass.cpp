#include "PyPTO/PyPTODialect.h"

#include "mlir/Dialect/Func/IR/FuncOps.h"
#include "mlir/Dialect/MemRef/IR/MemRef.h"
#include "mlir/IR/Builders.h"
#include "mlir/Pass/Pass.h"
#include "llvm/Support/raw_ostream.h"

using namespace mlir;
using namespace mlir::pypto;

namespace {

int64_t memrefBytes(MemRefType ty) {
  if (!ty || !ty.hasStaticShape())
    return 0;
  int64_t elems = ty.getNumElements();
  int64_t elemBytes = std::max<int64_t>(1, ty.getElementTypeBitWidth() / 8);
  return elems * elemBytes;
}

/// 核心优化 Pass 1：Tile 算子融合（消除 GM 中间往返）
/// 查找模式：
///   %tmp = memref.alloc() : memref<MxNxf32>
///   pypto.tstore %tile, %tmp
///   %next = pypto.tload %tmp
/// 直接 RAUW 把 %next 替换成片上的 %tile，并删除 tload / tstore / alloc！
struct TileFusionPass
    : public PassWrapper<TileFusionPass, OperationPass<func::FuncOp>> {
  MLIR_DEFINE_EXPLICIT_INTERNAL_INLINE_TYPE_ID(TileFusionPass)

  StringRef getArgument() const final { return "pypto-fusion"; }
  StringRef getDescription() const final {
    return "Fuse producer-consumer tile ops by eliminating intermediate GM round-trips";
  }

  void runOnOperation() override {
    func::FuncOp func = getOperation();
    int64_t fusedPairs = 0;
    int64_t savedBytes = 0;

    // 反复扫描直到不动点（处理连续多层融合：matmul -> add -> relu）
    bool changed = true;
    while (changed) {
      changed = false;
      SmallVector<TLoadOp> loads;
      func.walk([&](TLoadOp op) { loads.push_back(op); });

      for (TLoadOp load : loads) {
        if (!load || !load->getBlock())
          continue;
        auto alloc = load.getSrc().getDefiningOp<memref::AllocOp>();
        if (!alloc)
          continue;

        // 找到向同一个临时 %alloc 写入的唯一 tstore
        TStoreOp matchingStore;
        int storeCount = 0;
        for (Operation *user : alloc->getUsers()) {
          if (auto st = dyn_cast<TStoreOp>(user)) {
            matchingStore = st;
            storeCount++;
          }
        }
        if (storeCount != 1 || !matchingStore)
          continue;

        // 确保没有其他读取/逃逸使用（仅剩这一对 store + load）
        int64_t userCount = 0;
        for (Operation *u : alloc->getUsers()) {
          (void)u;
          userCount++;
        }
        if (userCount != 2)
          continue;

        Value producedTile = matchingStore.getSrc();
        // RAUW：直接把下游消费 %next 的地方接到片上 %tile
        load.getResult().replaceAllUsesWith(producedTile);

        auto memTy = cast<MemRefType>(alloc.getType());
        savedBytes += memrefBytes(memTy) * 2; // 1 write + 1 read saved
        fusedPairs++;

        load.erase();
        matchingStore.erase();
        alloc.erase();
        changed = true;
        break;
      }
    }

    OpBuilder builder(func.getContext());
    func->setAttr("pypto.fused_pairs", builder.getI64IntegerAttr(fusedPairs));
    func->setAttr("pypto.saved_gm_bytes", builder.getI64IntegerAttr(savedBytes));

    llvm::errs() << "[pypto-fusion] @" << func.getName()
                 << ": eliminated " << fusedPairs
                 << " GM round-trip(s), saved " << (savedBytes / 1024.0)
                 << " KiB of GM traffic\n";
  }
};

} // namespace

namespace mlir::pypto {
std::unique_ptr<Pass> createTileFusionPass() {
  return std::make_unique<TileFusionPass>();
}
void registerTileFusionPass() { PassRegistration<TileFusionPass>(); }
} // namespace mlir::pypto
