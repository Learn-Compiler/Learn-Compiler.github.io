#ifndef PYPTO_DIALECT_TD
#define PYPTO_DIALECT_TD

include "mlir/IR/OpBase.td"

def PyPTO_Dialect : Dialect {
  let name = "pypto";
  let summary = "Mini Huawei PyPTO / PTO-ISA inspired tile dialect for teaching";
  let description = [{
    A lightweight MLIR dialect modeling core concepts from Huawei PyPTO:
    - Explicit memory spaces (gm, l1, ub) and tile types (!pypto.tile)
    - Tile movement primitives (tload, tstore)
    - Cube (AIC) vs Vector (AIV) compute ops (tmatmul, tadd, trelu)
    - Explicit cross-core pipeline synchronization (tsync)
  }];
  let cppNamespace = "::mlir::pypto";
  let useDefaultTypePrinterParser = 1;
}

class PyPTO_Op<string mnemonic, list<Trait> traits = []>
    : Op<PyPTO_Dialect, mnemonic, traits>;

#endif // PYPTO_DIALECT_TD
