#include "PyPTO/PyPTODialect.h"

#include "mlir/IR/Builders.h"
#include "mlir/IR/DialectImplementation.h"
#include "llvm/ADT/TypeSwitch.h"

using namespace mlir;
using namespace mlir::pypto;

#include "PyPTO/PyPTODialect.cpp.inc"

#define GET_TYPEDEF_CLASSES
#include "PyPTO/PyPTOTypes.cpp.inc"

#define GET_OP_CLASSES
#include "PyPTO/PyPTOOps.cpp.inc"

void PyPTODialect::initialize() {
  addTypes<
#define GET_TYPEDEF_LIST
#include "PyPTO/PyPTOTypes.cpp.inc"
      >();
  addOperations<
#define GET_OP_LIST
#include "PyPTO/PyPTOOps.cpp.inc"
      >();
}

// Custom syntax: !pypto.tile<256x256xf32, "ub">
Type TileType::parse(AsmParser &parser) {
  if (parser.parseLess())
    return Type();

  SmallVector<int64_t, 2> dims;
  Type elemType;
  if (parser.parseDimensionList(dims, /*allowDynamic=*/false) ||
      parser.parseType(elemType))
    return Type();
  if (dims.size() != 2) {
    parser.emitError(parser.getCurrentLocation(),
                     "pypto.tile expects a 2D shape (rows x cols)");
    return Type();
  }

  std::string space;
  if (parser.parseComma() || parser.parseKeywordOrString(&space) ||
      parser.parseGreater())
    return Type();

  if (space != "gm" && space != "l1" && space != "ub") {
    parser.emitError(parser.getCurrentLocation(),
                     "pypto.tile space must be 'gm', 'l1', or 'ub'");
    return Type();
  }

  return TileType::get(parser.getContext(), dims[0], dims[1], elemType, space);
}

void TileType::print(AsmPrinter &printer) const {
  printer << "<" << getRows() << "x" << getCols() << "x" << getElementType()
          << ", \"" << getSpace() << "\">";
}
