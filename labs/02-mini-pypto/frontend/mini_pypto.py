"""mini-pypto Python DSL 前端：以华为 PyPTO 风格编写 Tile 核函数并生成 pypto MLIR 方言。"""
from __future__ import annotations
import argparse
import ast
import inspect
import textwrap
from pathlib import Path
from typing import Dict, Tuple


def _fmt_memref(shape: Tuple[int, int], elem: str = "f32") -> str:
    return f"memref<{shape[0]}x{shape[1]}x{elem}>"


def _fmt_tile(shape: Tuple[int, int], space: str = "ub", elem: str = "f32") -> str:
    return f'!pypto.tile<{shape[0]}x{shape[1]}x{elem}, "{space}">'


class _KernelPlaceholder:
    def __call__(self, *args, **kwargs):
        raise RuntimeError("mini-pypto kernel is compiled via emit_mlir(), not executed directly")


def kernel(tile_shape: Tuple[int, int] = (64, 64)):
    """PyPTO 风格核函数装饰器：记录 tile_shape 与源码 AST。"""

    def decorator(fn):
        fn._pypto_tile_shape = tile_shape
        return fn

    return decorator


# 这些符号在 AST 追踪中识别，体现华为 PTO-ISA 原语
def tload(src, space: str = "ub"): ...
def tstore(tile, dst): ...
def tmatmul(lhs, rhs): ...
def tadd(lhs, rhs): ...
def trelu(x): ...
def alloc_gm(shape): ...


def emit_pypto_mlir(
    fn,
    arg_shapes: Dict[str, Tuple[int, int]],
    func_name: str | None = None,
) -> str:
    """将 @pypto.kernel 函数通过 Python AST 编译为合法的 pypto 方言 .mlir。"""
    src = textwrap.dedent(inspect.getsource(fn))
    tree = ast.parse(src)
    func_def = next(n for n in tree.body if isinstance(n, ast.FunctionDef))
    name = func_name or func_def.name
    tm, tn = getattr(fn, "_pypto_tile_shape", (64, 64))

    args_sig = []
    # env maps Python var name -> (ssa_name, kind, shape, space)
    env: Dict[str, Tuple[str, str, Tuple[int, int], str]] = {}
    for arg in func_def.args.args:
        shape = arg_shapes[arg.arg]
        ssa = f"%{arg.arg}"
        args_sig.append(f"{ssa}: {_fmt_memref(shape)}")
        env[arg.arg] = (ssa, "memref", shape, "gm")

    next_id = 0
    lines = []

    def fresh() -> str:
        nonlocal next_id
        s = f"%{next_id}"
        next_id += 1
        return s

    for stmt in func_def.body:
        if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Constant):
            continue  # skip docstring

        if isinstance(stmt, ast.Assign):
            target = stmt.targets[0].id
            call = stmt.value
            op_name = call.func.attr if isinstance(call.func, ast.Attribute) else call.func.id

            if op_name == "alloc_gm":
                sh = tuple(ast.literal_eval(call.args[0]))
                ssa = fresh()
                lines.append(f"    {ssa} = memref.alloc() : {_fmt_memref(sh)}")
                env[target] = (ssa, "memref", sh, "gm")

            elif op_name == "tload":
                src_ssa, _, src_sh, _ = env[call.args[0].id]
                space = "ub"
                for kw in call.keywords:
                    if kw.arg == "space":
                        space = ast.literal_eval(kw.value)
                ssa = fresh()
                lines.append(
                    f"    {ssa} = pypto.tload {src_ssa} "
                    f"{{tile_m = {tm} : i64, tile_n = {tn} : i64}} "
                    f": {_fmt_memref(src_sh)} -> {_fmt_tile(src_sh, space)}"
                )
                env[target] = (ssa, "tile", src_sh, space)

            elif op_name == "tmatmul":
                l_ssa, _, l_sh, _ = env[call.args[0].id]
                r_ssa, _, r_sh, _ = env[call.args[1].id]
                out_sh = (l_sh[0], r_sh[1])
                ssa = fresh()
                lines.append(
                    f"    {ssa} = pypto.tmatmul {l_ssa}, {r_ssa} : "
                    f"({_fmt_tile(l_sh, env[call.args[0].id][3])}, "
                    f"{_fmt_tile(r_sh, env[call.args[1].id][3])}) -> {_fmt_tile(out_sh, 'ub')}"
                )
                env[target] = (ssa, "tile", out_sh, "ub")

            elif op_name == "tadd":
                l_ssa, _, l_sh, l_sp = env[call.args[0].id]
                r_ssa, _, r_sh, r_sp = env[call.args[1].id]
                out_sh = (max(l_sh[0], r_sh[0]), max(l_sh[1], r_sh[1]))
                ssa = fresh()
                lines.append(
                    f"    {ssa} = pypto.tadd {l_ssa}, {r_ssa} : "
                    f"({_fmt_tile(l_sh, l_sp)}, {_fmt_tile(r_sh, r_sp)}) -> {_fmt_tile(out_sh, 'ub')}"
                )
                env[target] = (ssa, "tile", out_sh, "ub")

            elif op_name == "trelu":
                x_ssa, _, x_sh, x_sp = env[call.args[0].id]
                ssa = fresh()
                lines.append(
                    f"    {ssa} = pypto.trelu {x_ssa} : "
                    f"{_fmt_tile(x_sh, x_sp)} -> {_fmt_tile(x_sh, 'ub')}"
                )
                env[target] = (ssa, "tile", x_sh, "ub")

            else:
                raise NotImplementedError(f"Unsupported mini-pypto op: {op_name}")

        elif isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
            call = stmt.value
            op_name = call.func.attr if isinstance(call.func, ast.Attribute) else call.func.id
            if op_name == "tstore":
                t_ssa, _, t_sh, t_sp = env[call.args[0].id]
                d_ssa, _, d_sh, _ = env[call.args[1].id]
                lines.append(
                    f"    pypto.tstore {t_ssa}, {d_ssa} : {_fmt_tile(t_sh, t_sp)}, {_fmt_memref(d_sh)}"
                )
            else:
                raise NotImplementedError(f"Unsupported statement call: {op_name}")
        else:
            raise NotImplementedError(f"Unsupported AST stmt: {type(stmt).__name__}")

    header = f"// Generated by mini-pypto DSL (@kernel tile_shape=({tm}, {tn}))\n"
    return "\n".join([
        header + "module {",
        f"  func.func @{name}({', '.join(args_sig)}) attributes {{llvm.emit_c_interface}} {{",
        *lines,
        "    return",
        "  }",
        "}",
        "",
    ])


# ============================================================
# 示例核函数：未融合（显式中间 GM 往返），交给 --pypto-fusion 自动优化！
# ============================================================
@kernel(tile_shape=(64, 64))
def linear_relu_kernel(A, B, Bias, Out):
    """C = ReLU(A @ B + Bias) —— 模拟逐算子写回 GM 的原始图，供 MLIR Pass 自动融合"""
    tmp_mm = alloc_gm((256, 256))
    a_t = tload(A, space="l1")
    b_t = tload(B, space="l1")
    mm_t = tmatmul(a_t, b_t)
    tstore(mm_t, tmp_mm)

    mm_reload = tload(tmp_mm, space="ub")
    bias_t = tload(Bias, space="ub")
    add_t = tadd(mm_reload, bias_t)
    tmp_add = alloc_gm((256, 256))
    tstore(add_t, tmp_add)

    add_reload = tload(tmp_add, space="ub")
    out_t = trelu(add_reload)
    tstore(out_t, Out)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    mlir = emit_pypto_mlir(
        linear_relu_kernel,
        {
            "A": (256, 256),
            "B": (256, 256),
            "Bias": (1, 256),
            "Out": (256, 256),
        },
        func_name="linear_relu",
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(mlir, encoding="utf-8")
    print(f"[mini-pypto] wrote {args.out} ({len(mlir.splitlines())} lines)")


if __name__ == "__main__":
    main()
