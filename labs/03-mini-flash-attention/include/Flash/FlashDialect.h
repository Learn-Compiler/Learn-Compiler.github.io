#ifndef FLASH_DIALECT_H
#define FLASH_DIALECT_H

#include "mlir/Bytecode/BytecodeOpInterface.h"
#include "mlir/IR/BuiltinAttributes.h"
#include "mlir/IR/BuiltinTypes.h"
#include "mlir/IR/Dialect.h"
#include "mlir/IR/OpDefinition.h"

#include "Flash/FlashDialect.h.inc"

#define GET_OP_CLASSES
#include "Flash/FlashOps.h.inc"

#endif // FLASH_DIALECT_H
