#ifndef PYPTO_OPS_TD
#define PYPTO_OPS_TD

include "PyPTO/PyPTODialect.td"
include "PyPTO/PyPTOTypes.td"
include "mlir/Interfaces/SideEffectInterfaces.td"

// GM (memref) -> on-chip tile (l1 / ub)
def PyPTO_TLoadOp : PyPTO_Op<"tload"> {
  let summary = "Explicit tile load from Global Memory (GM) to on-chip L1/UB";
  let arguments = (ins
    AnyMemRef:$src,
    OptionalAttr<I64Attr>:$tile_m,
    OptionalAttr<I64Attr>:$tile_n,
    OptionalAttr<BoolAttr>:$ping_pong,
    OptionalAttr<I64Attr>:$buffer_slot,
    OptionalAttr<StrAttr>:$pipeline_stage
  );
  let results = (outs PyPTO_TileType:$result);
  let assemblyFormat = "$src attr-dict `:` type($src) `->` type($result)";
}

// on-chip tile (l1 / ub) -> GM (memref)
def PyPTO_TStoreOp : PyPTO_Op<"tstore"> {
  let summary = "Explicit tile store from on-chip L1/UB back to Global Memory (GM)";
  let arguments = (ins
    PyPTO_TileType:$src,
    AnyMemRef:$dst,
    OptionalAttr<BoolAttr>:$ping_pong,
    OptionalAttr<I64Attr>:$buffer_slot,
    OptionalAttr<StrAttr>:$pipeline_stage
  );
  let assemblyFormat = "$src `,` $dst attr-dict `:` type($src) `,` type($dst)";
}

// Cube / AIC matrix multiply tile op
def PyPTO_TMatmulOp : PyPTO_Op<"tmatmul", [Pure]> {
  let summary = "Tile matrix multiplication mapped to Cube/AIC core";
  let arguments = (ins
    PyPTO_TileType:$lhs,
    PyPTO_TileType:$rhs,
    OptionalAttr<StrAttr>:$core
  );
  let results = (outs PyPTO_TileType:$result);
  let assemblyFormat = "$lhs `,` $rhs attr-dict `:` `(` type($lhs) `,` type($rhs) `)` `->` type($result)";
}

// Vector / AIV elementwise or bias add tile op
def PyPTO_TAddOp : PyPTO_Op<"tadd", [Pure]> {
  let summary = "Tile elementwise / broadcast add mapped to Vector/AIV core";
  let arguments = (ins
    PyPTO_TileType:$lhs,
    PyPTO_TileType:$rhs,
    OptionalAttr<StrAttr>:$core
  );
  let results = (outs PyPTO_TileType:$result);
  let assemblyFormat = "$lhs `,` $rhs attr-dict `:` `(` type($lhs) `,` type($rhs) `)` `->` type($result)";
}

// Vector / AIV ReLU activation tile op
def PyPTO_TReluOp : PyPTO_Op<"trelu", [Pure]> {
  let summary = "Tile ReLU activation mapped to Vector/AIV core";
  let arguments = (ins
    PyPTO_TileType:$input,
    OptionalAttr<StrAttr>:$core
  );
  let results = (outs PyPTO_TileType:$result);
  let assemblyFormat = "$input attr-dict `:` type($input) `->` type($result)";
}

// Explicit cross-core synchronization (models AIC <-> AIV set_flag/wait_flag)
def PyPTO_TSyncOp : PyPTO_Op<"tsync"> {
  let summary = "Explicit pipeline synchronization token between AIC and AIV cores";
  let arguments = (ins
    StrAttr:$from_core,
    StrAttr:$to_core,
    I64Attr:$event_id
  );
  let assemblyFormat = "attr-dict";
}

#endif // PYPTO_OPS_TD
