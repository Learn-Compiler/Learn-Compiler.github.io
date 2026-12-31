#ifndef FLASH_OPS_TD
#define FLASH_OPS_TD

include "mlir/IR/OpBase.td"

def Flash_Dialect : Dialect {
  let name = "flash";
  let summary = "High-level Attention dialect for automatic Naive vs FlashAttention lowering";
  let cppNamespace = "::mlir::flash";
}

def Flash_AttentionOp : Op<Flash_Dialect, "attention"> {
  let summary = "High-level Scaled Dot-Product Attention: O = softmax(Q @ K^T * scale) @ V";
  let arguments = (ins
    AnyMemRef:$query,
    AnyMemRef:$key,
    AnyMemRef:$value,
    AnyMemRef:$output,
    I64Attr:$br,
    I64Attr:$bc,
    F32Attr:$scale
  );
  let assemblyFormat = "$query `,` $key `,` $value `,` $output attr-dict `:` type($query) `,` type($key) `,` type($value) `,` type($output)";
}

#endif // FLASH_OPS_TD
