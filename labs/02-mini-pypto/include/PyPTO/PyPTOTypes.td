#ifndef PYPTO_TYPES_TD
#define PYPTO_TYPES_TD

include "mlir/IR/AttrTypeBase.td"
include "PyPTO/PyPTODialect.td"

class PyPTO_Type<string name, string typeMnemonic, list<Trait> traits = []>
    : TypeDef<PyPTO_Dialect, name, traits> {
  let mnemonic = typeMnemonic;
}

def PyPTO_TileType : PyPTO_Type<"Tile", "tile"> {
  let summary = "On-chip tile stored in a specific Ascend-like memory space";
  let parameters = (ins
    "int64_t":$rows,
    "int64_t":$cols,
    "mlir::Type":$elementType,
    StringRefParameter<"memory space (gm|l1|ub)">:$space
  );
  let hasCustomAssemblyFormat = 1;
}

#endif // PYPTO_TYPES_TD
