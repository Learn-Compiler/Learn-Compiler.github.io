#ifndef PYPTO_DIALECT_H
#define PYPTO_DIALECT_H

#include "mlir/Bytecode/BytecodeOpInterface.h"
#include "mlir/IR/BuiltinAttributes.h"
#include "mlir/IR/BuiltinTypes.h"
#include "mlir/IR/Dialect.h"
#include "mlir/IR/OpDefinition.h"
#include "mlir/Interfaces/SideEffectInterfaces.h"

#include "PyPTO/PyPTODialect.h.inc"

#define GET_TYPEDEF_CLASSES
#include "PyPTO/PyPTOTypes.h.inc"

#define GET_OP_CLASSES
#include "PyPTO/PyPTOOps.h.inc"

#endif // PYPTO_DIALECT_H
