"""生成两份真实 MLIR 19 文件：Naive Attention (O(S^2)) vs Tiled FlashAttention (Online Softmax)."""
from __future__ import annotations
import argparse
import math
from pathlib import Path

SEQ = 256
DIM = 64
BR = 32
BC = 32
SCALE = 1.0 / math.sqrt(DIM)  # 0.125


def gen_naive_attention() -> str:
    return f"""// Naive Attention: materializes full {SEQ}x{SEQ} scores & probs buffers (512 KiB intermediate!)
module {{
  func.func @naive_attention(%Q: memref<{SEQ}x{DIM}xf32>, %K: memref<{SEQ}x{DIM}xf32>, %V: memref<{SEQ}x{DIM}xf32>, %O: memref<{SEQ}x{DIM}xf32>) attributes {{llvm.emit_c_interface}} {{
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %cS = arith.constant {SEQ} : index
    %cD = arith.constant {DIM} : index
    %zero = arith.constant 0.0 : f32
    %neg_inf = arith.constant -3.40282347e+38 : f32
    %scale = arith.constant {SCALE:.8f} : f32

    // O(S^2) 中间矩阵：scores (256 KiB) + probs (256 KiB) = 512 KiB
    %scores = memref.alloc() : memref<{SEQ}x{SEQ}xf32>
    %probs = memref.alloc() : memref<{SEQ}x{SEQ}xf32>

    // 1) scores = (Q @ K^T) * scale
    scf.for %i = %c0 to %cS step %c1 {{
      scf.for %j = %c0 to %cS step %c1 {{
        %acc = scf.for %d = %c0 to %cD step %c1 iter_args(%sum = %zero) -> (f32) {{
          %qv = memref.load %Q[%i, %d] : memref<{SEQ}x{DIM}xf32>
          %kv = memref.load %K[%j, %d] : memref<{SEQ}x{DIM}xf32>
          %p = arith.mulf %qv, %kv : f32
          %ns = arith.addf %sum, %p : f32
          scf.yield %ns : f32
        }}
        %scaled = arith.mulf %acc, %scale : f32
        memref.store %scaled, %scores[%i, %j] : memref<{SEQ}x{SEQ}xf32>
      }}
    }}

    // 2) Safe Softmax (2 passes over scores row)
    scf.for %i = %c0 to %cS step %c1 {{
      %row_max = scf.for %j = %c0 to %cS step %c1 iter_args(%m = %neg_inf) -> (f32) {{
        %sv = memref.load %scores[%i, %j] : memref<{SEQ}x{SEQ}xf32>
        %nm = arith.maximumf %m, %sv : f32
        scf.yield %nm : f32
      }}
      %row_sum = scf.for %j = %c0 to %cS step %c1 iter_args(%s = %zero) -> (f32) {{
        %sv = memref.load %scores[%i, %j] : memref<{SEQ}x{SEQ}xf32>
        %diff = arith.subf %sv, %row_max : f32
        %e = math.exp %diff : f32
        memref.store %e, %probs[%i, %j] : memref<{SEQ}x{SEQ}xf32>
        %ns = arith.addf %s, %e : f32
        scf.yield %ns : f32
      }}
      scf.for %j = %c0 to %cS step %c1 {{
        %e = memref.load %probs[%i, %j] : memref<{SEQ}x{SEQ}xf32>
        %p = arith.divf %e, %row_sum : f32
        memref.store %p, %probs[%i, %j] : memref<{SEQ}x{SEQ}xf32>
      }}
    }}

    // 3) O = probs @ V
    scf.for %i = %c0 to %cS step %c1 {{
      scf.for %d = %c0 to %cD step %c1 {{
        %acc = scf.for %j = %c0 to %cS step %c1 iter_args(%sum = %zero) -> (f32) {{
          %pv = memref.load %probs[%i, %j] : memref<{SEQ}x{SEQ}xf32>
          %vv = memref.load %V[%j, %d] : memref<{SEQ}x{DIM}xf32>
          %p = arith.mulf %pv, %vv : f32
          %ns = arith.addf %sum, %p : f32
          scf.yield %ns : f32
        }}
        memref.store %acc, %O[%i, %d] : memref<{SEQ}x{DIM}xf32>
      }}
    }}

    memref.dealloc %scores : memref<{SEQ}x{SEQ}xf32>
    memref.dealloc %probs : memref<{SEQ}x{SEQ}xf32>
    return
  }}
}}
"""


def gen_flash_attention() -> str:
    return f"""// FlashAttention (Online Softmax): zero SxS global matrix! Only {BR}x{BC} (4 KiB) score tile!
module {{
  func.func @flash_attention(%Q: memref<{SEQ}x{DIM}xf32>, %K: memref<{SEQ}x{DIM}xf32>, %V: memref<{SEQ}x{DIM}xf32>, %O: memref<{SEQ}x{DIM}xf32>) attributes {{llvm.emit_c_interface}} {{
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %cS = arith.constant {SEQ} : index
    %cD = arith.constant {DIM} : index
    %cBr = arith.constant {BR} : index
    %cBc = arith.constant {BC} : index
    %zero = arith.constant 0.0 : f32
    %neg_inf = arith.constant -3.40282347e+38 : f32
    %scale = arith.constant {SCALE:.8f} : f32

    // O(Br * Bc) 片上暂存：4 KiB 分数块 + 128B m_i + 128B l_i + 8 KiB O_tile = 12.25 KiB
    %s_tile = memref.alloca() : memref<{BR}x{BC}xf32>
    %m_i = memref.alloca() : memref<{BR}xf32>
    %l_i = memref.alloca() : memref<{BR}xf32>
    %o_tile = memref.alloca() : memref<{BR}x{DIM}xf32>

    scf.for %i0 = %c0 to %cS step %cBr {{
      // 初始化 Online Softmax 状态 (m_i = -inf, l_i = 0, o_tile = 0)
      scf.for %r = %c0 to %cBr step %c1 {{
        memref.store %neg_inf, %m_i[%r] : memref<{BR}xf32>
        memref.store %zero, %l_i[%r] : memref<{BR}xf32>
        scf.for %d = %c0 to %cD step %c1 {{
          memref.store %zero, %o_tile[%r, %d] : memref<{BR}x{DIM}xf32>
        }}
      }}

      // 流式遍历 K/V 块（j0 = 0, 32, 64, ..., 224）
      scf.for %j0 = %c0 to %cS step %cBc {{
        // 1) AIC-like: 计算当前 Br x Bc 分数块 S_ij = (Q_i @ K_j^T) * scale
        scf.for %r = %c0 to %cBr step %c1 {{
          %gi = arith.addi %i0, %r : index
          scf.for %c = %c0 to %cBc step %c1 {{
            %gj = arith.addi %j0, %c : index
            %acc = scf.for %d = %c0 to %cD step %c1 iter_args(%sum = %zero) -> (f32) {{
              %qv = memref.load %Q[%gi, %d] : memref<{SEQ}x{DIM}xf32>
              %kv = memref.load %K[%gj, %d] : memref<{SEQ}x{DIM}xf32>
              %p = arith.mulf %qv, %kv : f32
              %ns = arith.addf %sum, %p : f32
              scf.yield %ns : f32
            }}
            %sc = arith.mulf %acc, %scale : f32
            memref.store %sc, %s_tile[%r, %c] : memref<{BR}x{BC}xf32>
          }}
        }}

        // 2) AIV-like: Online Softmax 更新 m_new, alpha, l_new 并重标定 O_tile
        scf.for %r = %c0 to %cBr step %c1 {{
          %m_old = memref.load %m_i[%r] : memref<{BR}xf32>
          %l_old = memref.load %l_i[%r] : memref<{BR}xf32>

          %m_new = scf.for %c = %c0 to %cBc step %c1 iter_args(%m = %m_old) -> (f32) {{
            %sv = memref.load %s_tile[%r, %c] : memref<{BR}x{BC}xf32>
            %nm = arith.maximumf %m, %sv : f32
            scf.yield %nm : f32
          }}

          %m_diff = arith.subf %m_old, %m_new : f32
          %alpha = math.exp %m_diff : f32

          %l_ij = scf.for %c = %c0 to %cBc step %c1 iter_args(%s = %zero) -> (f32) {{
            %sv = memref.load %s_tile[%r, %c] : memref<{BR}x{BC}xf32>
            %d_val = arith.subf %sv, %m_new : f32
            %p = math.exp %d_val : f32
            memref.store %p, %s_tile[%r, %c] : memref<{BR}x{BC}xf32>
            %ns = arith.addf %s, %p : f32
            scf.yield %ns : f32
          }}

          %l_scaled = arith.mulf %l_old, %alpha : f32
          %l_new = arith.addf %l_scaled, %l_ij : f32
          memref.store %m_new, %m_i[%r] : memref<{BR}xf32>
          memref.store %l_new, %l_i[%r] : memref<{BR}xf32>

          // 重标定旧输出 O_i = O_i * alpha + P_ij @ V_j
          scf.for %d = %c0 to %cD step %c1 {{
            %o_old = memref.load %o_tile[%r, %d] : memref<{BR}x{DIM}xf32>
            %o_rescaled = arith.mulf %o_old, %alpha : f32
            %o_new = scf.for %c = %c0 to %cBc step %c1 iter_args(%acc = %o_rescaled) -> (f32) {{
              %gj = arith.addi %j0, %c : index
              %pv = memref.load %s_tile[%r, %c] : memref<{BR}x{BC}xf32>
              %vv = memref.load %V[%gj, %d] : memref<{SEQ}x{DIM}xf32>
              %prod = arith.mulf %pv, %vv : f32
              %na = arith.addf %acc, %prod : f32
              scf.yield %na : f32
            }}
            memref.store %o_new, %o_tile[%r, %d] : memref<{BR}x{DIM}xf32>
          }}
        }}
      }}

      // 3) 仅在所有 K/V 块流完后归一化一次并写回 GM Out
      scf.for %r = %c0 to %cBr step %c1 {{
        %gi = arith.addi %i0, %r : index
        %denom = memref.load %l_i[%r] : memref<{BR}xf32>
        scf.for %d = %c0 to %cD step %c1 {{
          %ov = memref.load %o_tile[%r, %d] : memref<{BR}x{DIM}xf32>
          %norm = arith.divf %ov, %denom : f32
          memref.store %norm, %O[%gi, %d] : memref<{SEQ}x{DIM}xf32>
        }}
      }}
    }}

    return
  }}
}}
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", type=Path, required=True)
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    p1 = args.out_dir / "01_naive_attention.mlir"
    p2 = args.out_dir / "02_flash_attention.mlir"
    p1.write_text(gen_naive_attention(), encoding="utf-8")
    p2.write_text(gen_flash_attention(), encoding="utf-8")
    print(f"[attention_mlir] wrote {p1.name} ({len(p1.read_text().splitlines())} lines), {p2.name} ({len(p2.read_text().splitlines())} lines)")


if __name__ == "__main__":
    main()
