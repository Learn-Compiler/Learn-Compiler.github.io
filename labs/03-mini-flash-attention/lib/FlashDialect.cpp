#include "Flash/FlashDialect.h"
#include "mlir/IR/Builders.h"

using namespace mlir;
using namespace mlir::flash;

#include "Flash/FlashDialect.cpp.inc"

#define GET_OP_CLASSES
#include "Flash/FlashOps.cpp.inc"

void FlashDialect::initialize() {
  addOperations<
#define GET_OP_LIST
#include "Flash/FlashOps.cpp.inc"
      >();
}
