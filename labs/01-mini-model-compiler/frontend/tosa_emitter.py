"""极简 MLIR TOSA Dialect 文本 IR 发射器（ONNX 与 PyTorch 前端共用）。"""
from __future__ import annotations
from dataclasses import dataclass
from typing import Iterable, List, Sequence, Tuple
import numpy as np


def fmt_tensor_type(shape: Sequence[int], elem: str = "f32") -> str:
    dims = "x".join(str(int(d)) for d in shape)
    return f"tensor<{dims}x{elem}>"


def _fmt_float(val: float) -> str:
    # MLIR requires floating-point literals to contain '.' or 'e'
    s = f"{float(val):.7e}"
    return s


def _fmt_nested_list(arr: np.ndarray) -> str:
    if arr.ndim == 0:
        return _fmt_float(float(arr))
    if arr.ndim == 1:
        return "[" + ", ".join(_fmt_float(float(v)) for v in arr) + "]"
    return "[" + ", ".join(_fmt_nested_list(sub) for sub in arr) + "]"


@dataclass
class SSAValue:
    name: str
    shape: Tuple[int, ...]
    elem: str = "f32"

    @property
    def mlir_type(self) -> str:
        return fmt_tensor_type(self.shape, self.elem)


class TosaEmitter:
    """将高层算子逐条发射为合法的 MLIR 19 TOSA IR。"""

    def __init__(self, func_name: str = "forward") -> None:
        self.func_name = func_name
        self._next_id = 0
        self._arg_types: List[str] = []
        self._lines: List[str] = []

    def _fresh(self) -> str:
        name = f"%{self._next_id}"
        self._next_id += 1
        return name

    def add_input(self, shape: Sequence[int], elem: str = "f32") -> SSAValue:
        idx = len(self._arg_types)
        shape_t = tuple(int(d) for d in shape)
        self._arg_types.append(f"%arg{idx}: {fmt_tensor_type(shape_t, elem)}")
        return SSAValue(name=f"%arg{idx}", shape=shape_t, elem=elem)

    def const(self, arr: np.ndarray) -> SSAValue:
        arr = np.asarray(arr, dtype=np.float32)
        val = SSAValue(name=self._fresh(), shape=tuple(int(d) for d in arr.shape))
        dense_str = _fmt_nested_list(arr)
        self._lines.append(
            f'    {val.name} = "tosa.const"() <{{value = dense<{dense_str}> : {val.mlir_type}}}> : () -> {val.mlir_type}'
        )
        return val

    def reshape(self, x: SSAValue, new_shape: Sequence[int]) -> SSAValue:
        target = tuple(int(d) for d in new_shape)
        if x.shape == target:
            return x
        assert int(np.prod(x.shape)) == int(np.prod(target)), (
            f"reshape element count mismatch: {x.shape} -> {target}"
        )
        out = SSAValue(name=self._fresh(), shape=target, elem=x.elem)
        dims = ", ".join(str(d) for d in target)
        self._lines.append(
            f'    {out.name} = tosa.reshape {x.name} {{new_shape = array<i64: {dims}>}} : ({x.mlir_type}) -> {out.mlir_type}'
        )
        return out

    def matmul_2d(self, a: SSAValue, b: SSAValue) -> SSAValue:
        """2D 矩阵乘：通过 reshape 升到 3D 调用 tosa.matmul，再 reshape 回 2D。"""
        assert len(a.shape) == 2 and len(b.shape) == 2, f"Expected 2D tensors, got {a.shape}, {b.shape}"
        m, k1 = a.shape
        k2, n = b.shape
        assert k1 == k2, f"matmul K mismatch: {a.shape} x {b.shape}"

        a3 = self.reshape(a, (1, m, k1))
        b3 = self.reshape(b, (1, k2, n))
        c3 = SSAValue(name=self._fresh(), shape=(1, m, n), elem=a.elem)
        self._lines.append(
            f"    {c3.name} = tosa.matmul {a3.name}, {b3.name} : ({a3.mlir_type}, {b3.mlir_type}) -> {c3.mlir_type}"
        )
        return self.reshape(c3, (m, n))

    def add(self, a: SSAValue, b: SSAValue) -> SSAValue:
        # Handle common bias case: (M, N) + (N,) -> reshape bias to (1, N)
        if len(a.shape) == 2 and len(b.shape) == 1 and a.shape[1] == b.shape[0]:
            b = self.reshape(b, (1, b.shape[0]))
        elif len(b.shape) == 2 and len(a.shape) == 1 and b.shape[1] == a.shape[0]:
            a = self.reshape(a, (1, a.shape[0]))
        out_shape = tuple(int(d) for d in np.broadcast_shapes(a.shape, b.shape))
        out = SSAValue(name=self._fresh(), shape=out_shape, elem=a.elem)
        self._lines.append(
            f"    {out.name} = tosa.add {a.name}, {b.name} : ({a.mlir_type}, {b.mlir_type}) -> {out.mlir_type}"
        )
        return out

    def relu(self, x: SSAValue) -> SSAValue:
        out = SSAValue(name=self._fresh(), shape=x.shape, elem=x.elem)
        self._lines.append(
            f"    {out.name} = tosa.clamp {x.name} "
            f"{{max_fp = 3.40282347e+38 : f32, max_int = 2147483647 : i64, "
            f"min_fp = 0.0 : f32, min_int = 0 : i64}} : ({x.mlir_type}) -> {out.mlir_type}"
        )
        return out

    def linear(self, x: SSAValue, weight: np.ndarray, bias: np.ndarray | None = None) -> SSAValue:
        """PyTorch nn.Linear 语义: y = x @ weight.T + bias"""
        w_t = self.const(np.asarray(weight, dtype=np.float32).T.copy())
        y = self.matmul_2d(x, w_t)
        if bias is not None:
            b = self.const(np.asarray(bias, dtype=np.float32).reshape(1, -1))
            y = self.add(y, b)
        return y

    def build_module(self, outputs: Iterable[SSAValue], comment: str = "") -> str:
        outs = list(outputs)
        out_types = ", ".join(o.mlir_type for o in outs)
        out_names = ", ".join(o.name for o in outs)
        args = ", ".join(self._arg_types)
        header = f"// {comment}\n" if comment else ""
        lines = [
            f"{header}module {{",
            f"  func.func @{self.func_name}({args}) -> {out_types} attributes {{llvm.emit_c_interface}} {{",
            *self._lines,
            f"    return {out_names} : {out_types}",
            "  }",
            "}",
            "",
        ]
        return "\n".join(lines)
