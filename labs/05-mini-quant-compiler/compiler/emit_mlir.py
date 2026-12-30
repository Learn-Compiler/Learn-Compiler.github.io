"""生成两份真实 MLIR 19 文件：FP32 MLP vs INT8 QDQ MLP (i8 x i8 -> i32 accum -> rescale)。"""
from __future__ import annotations
import json
from pathlib import Path

B, IN, H, OUT = 16, 128, 256, 64


def emit_fp32() -> str:
    return f"""module {{
  func.func @mlp_fp32(
      %X: memref<{B}x{IN}xf32>,
      %W1: memref<{IN}x{H}xf32>,
      %b1: memref<{H}xf32>,
      %W2: memref<{H}x{OUT}xf32>,
      %b2: memref<{OUT}xf32>,
      %Y: memref<{B}x{OUT}xf32>) attributes {{llvm.emit_c_interface}} {{
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %cB = arith.constant {B} : index
    %cIN = arith.constant {IN} : index
    %cH = arith.constant {H} : index
    %cOUT = arith.constant {OUT} : index
    %zero = arith.constant 0.0 : f32

    %mid = memref.alloca() : memref<{B}x{H}xf32>

    // Layer 1: ReLU(X @ W1 + b1)
    scf.for %i = %c0 to %cB step %c1 {{
      scf.for %j = %c0 to %cH step %c1 {{
        %acc = scf.for %k = %c0 to %cIN step %c1 iter_args(%s = %zero) -> (f32) {{
          %xv = memref.load %X[%i, %k] : memref<{B}x{IN}xf32>
          %wv = memref.load %W1[%k, %j] : memref<{IN}x{H}xf32>
          %p = arith.mulf %xv, %wv : f32
          %ns = arith.addf %s, %p : f32
          scf.yield %ns : f32
        }}
        %bv = memref.load %b1[%j] : memref<{H}xf32>
        %sum = arith.addf %acc, %bv : f32
        %r = arith.maximumf %sum, %zero : f32
        memref.store %r, %mid[%i, %j] : memref<{B}x{H}xf32>
      }}
    }}

    // Layer 2: mid @ W2 + b2
    scf.for %i = %c0 to %cB step %c1 {{
      scf.for %j = %c0 to %cOUT step %c1 {{
        %acc = scf.for %k = %c0 to %cH step %c1 iter_args(%s = %zero) -> (f32) {{
          %mv = memref.load %mid[%i, %k] : memref<{B}x{H}xf32>
          %wv = memref.load %W2[%k, %j] : memref<{H}x{OUT}xf32>
          %p = arith.mulf %mv, %wv : f32
          %ns = arith.addf %s, %p : f32
          scf.yield %ns : f32
        }}
        %bv = memref.load %b2[%j] : memref<{OUT}xf32>
        %sum = arith.addf %acc, %bv : f32
        memref.store %sum, %Y[%i, %j] : memref<{B}x{OUT}xf32>
      }}
    }}
    return
  }}
}}
"""


def emit_int8(scales: dict) -> str:
    m1 = scales["m1"]
    m2 = scales["m2"]
    inv_sa = scales["inv_s_act1"]
    return f"""module {{
  func.func @mlp_int8(
      %Xq: memref<{B}x{IN}xi8>,
      %W1q: memref<{IN}x{H}xi8>,
      %b1: memref<{H}xf32>,
      %W2q: memref<{H}x{OUT}xi8>,
      %b2: memref<{OUT}xf32>,
      %Y: memref<{B}x{OUT}xf32>) attributes {{llvm.emit_c_interface}} {{
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %cB = arith.constant {B} : index
    %cIN = arith.constant {IN} : index
    %cH = arith.constant {H} : index
    %cOUT = arith.constant {OUT} : index
    %izero = arith.constant 0 : i32
    %fzero = arith.constant 0.0 : f32
    %c127 = arith.constant 127.0 : f32
    %m1 = arith.constant {m1:.10e} : f32
    %m2 = arith.constant {m2:.10e} : f32
    %inv_sa = arith.constant {inv_sa:.10e} : f32

    // 中间激活也用 INT8 驻留！(16x256 i8 = 4 KiB，比 FP32 省 4x!)
    %mid_q = memref.alloca() : memref<{B}x{H}xi8>

    // Layer 1: i8 x i8 -> i32 累加 -> 反量化(m1) + b1 -> ReLU -> 重定量(i8)
    scf.for %i = %c0 to %cB step %c1 {{
      scf.for %j = %c0 to %cH step %c1 {{
        %acc = scf.for %k = %c0 to %cIN step %c1 iter_args(%s = %izero) -> (i32) {{
          %xq8 = memref.load %Xq[%i, %k] : memref<{B}x{IN}xi8>
          %wq8 = memref.load %W1q[%k, %j] : memref<{IN}x{H}xi8>
          %x32 = arith.extsi %xq8 : i8 to i32
          %w32 = arith.extsi %wq8 : i8 to i32
          %p32 = arith.muli %x32, %w32 : i32
          %ns = arith.addi %s, %p32 : i32
          scf.yield %ns : i32
        }}
        %acc_f = arith.sitofp %acc : i32 to f32
        %deq = arith.mulf %acc_f, %m1 : f32
        %bv = memref.load %b1[%j] : memref<{H}xf32>
        %sum = arith.addf %deq, %bv : f32
        %relued = arith.maximumf %sum, %fzero : f32
        %scaled = arith.mulf %relued, %inv_sa : f32
        %clamped = arith.minimumf %scaled, %c127 : f32
        %q32 = arith.fptosi %clamped : f32 to i32
        %q8 = arith.trunci %q32 : i32 to i8
        memref.store %q8, %mid_q[%i, %j] : memref<{B}x{H}xi8>
      }}
    }}

    // Layer 2: i8 x i8 -> i32 累加 -> 反量化(m2) + b2 -> FP32 输出
    scf.for %i = %c0 to %cB step %c1 {{
      scf.for %j = %c0 to %cOUT step %c1 {{
        %acc = scf.for %k = %c0 to %cH step %c1 iter_args(%s = %izero) -> (i32) {{
          %mq8 = memref.load %mid_q[%i, %k] : memref<{B}x{H}xi8>
          %wq8 = memref.load %W2q[%k, %j] : memref<{H}x{OUT}xi8>
          %m32 = arith.extsi %mq8 : i8 to i32
          %w32 = arith.extsi %wq8 : i8 to i32
          %p32 = arith.muli %m32, %w32 : i32
          %ns = arith.addi %s, %p32 : i32
          scf.yield %ns : i32
        }}
        %acc_f = arith.sitofp %acc : i32 to f32
        %deq = arith.mulf %acc_f, %m2 : f32
        %bv = memref.load %b2[%j] : memref<{OUT}xf32>
        %out = arith.addf %deq, %bv : f32
        memref.store %out, %Y[%i, %j] : memref<{B}x{OUT}xf32>
      }}
    }}
    return
  }}
}}
"""


def main() -> None:
    art = Path(__file__).resolve().parent.parent / "artifacts"
    scales = json.loads((art / "scales.json").read_text(encoding="utf-8"))
    p_fp = art / "01_fp32_mlp.mlir"
    p_i8 = art / "02_int8_mlp.mlir"
    p_fp.write_text(emit_fp32(), encoding="utf-8")
    p_i8.write_text(emit_int8(scales), encoding="utf-8")
    print(f"[emit_mlir] wrote {p_fp.name}, {p_i8.name}")


if __name__ == "__main__":
    main()
