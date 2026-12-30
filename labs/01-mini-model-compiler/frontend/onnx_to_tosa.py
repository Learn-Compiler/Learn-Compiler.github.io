"""ONNX 前端：解析真实 .onnx 文件（GraphProto），发射 MLIR TOSA Dialect。"""
from __future__ import annotations
import argparse
from pathlib import Path
from typing import Dict
import numpy as np
import onnx
from onnx import numpy_helper

from tosa_emitter import SSAValue, TosaEmitter


def _get_attr(node: onnx.NodeProto, name: str, default):
    for a in node.attribute:
        if a.name == name:
            if a.type == onnx.AttributeProto.INT:
                return int(a.i)
            if a.type == onnx.AttributeProto.FLOAT:
                return float(a.f)
    return default


def _static_shape(value_info: onnx.ValueInfoProto) -> tuple[int, ...]:
    dims = []
    for d in value_info.type.tensor_type.shape.dim:
        if d.dim_value <= 0:
            raise ValueError(f"Dynamic/unknown dim in {value_info.name}: {d}")
        dims.append(int(d.dim_value))
    return tuple(dims)


def compile_onnx_to_tosa(onnx_path: Path, func_name: str = "forward") -> str:
    model = onnx.load(str(onnx_path))
    onnx.checker.check_model(model)
    graph = model.graph

    inits: Dict[str, np.ndarray] = {
        init.name: numpy_helper.to_array(init).astype(np.float32)
        for init in graph.initializer
    }

    em = TosaEmitter(func_name=func_name)
    env: Dict[str, SSAValue] = {}

    for inp in graph.input:
        if inp.name in inits:
            continue
        env[inp.name] = em.add_input(_static_shape(inp))

    def get_val(name: str) -> SSAValue:
        if name in env:
            return env[name]
        if name in inits:
            v = em.const(inits[name])
            env[name] = v
            return v
        raise KeyError(f"Tensor '{name}' not found in graph env or initializers")

    for node in graph.node:
        op = node.op_type
        if op == "Gemm":
            trans_a = _get_attr(node, "transA", 0)
            trans_b = _get_attr(node, "transB", 0)
            alpha = _get_attr(node, "alpha", 1.0)
            beta = _get_attr(node, "beta", 1.0)
            if alpha != 1.0 or beta != 1.0 or trans_a != 0:
                raise NotImplementedError(f"Gemm only supports alpha=1, beta=1, transA=0 (got {alpha}, {beta}, {trans_a})")

            a = get_val(node.input[0])
            b_name = node.input[1]
            if trans_b:
                if b_name not in inits:
                    raise NotImplementedError("Dynamic transB is not supported in this mini frontend")
                b = em.const(inits[b_name].T.copy())
            else:
                b = get_val(b_name)
            y = em.matmul_2d(a, b)
            if len(node.input) >= 3 and node.input[2]:
                c = get_val(node.input[2])
                y = em.add(y, c)
            env[node.output[0]] = y

        elif op == "MatMul":
            y = em.matmul_2d(get_val(node.input[0]), get_val(node.input[1]))
            env[node.output[0]] = y

        elif op == "Add":
            y = em.add(get_val(node.input[0]), get_val(node.input[1]))
            env[node.output[0]] = y

        elif op == "Relu":
            y = em.relu(get_val(node.input[0]))
            env[node.output[0]] = y

        else:
            raise NotImplementedError(f"Unsupported ONNX op: {op}")

    outputs = [env[o.name] for o in graph.output]
    return em.build_module(outputs, comment=f"Generated from ONNX: {onnx_path.name}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--onnx", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    mlir = compile_onnx_to_tosa(args.onnx)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(mlir, encoding="utf-8")
    print(f"[onnx_to_tosa] wrote {args.out} ({len(mlir.splitlines())} lines)")


if __name__ == "__main__":
    main()
