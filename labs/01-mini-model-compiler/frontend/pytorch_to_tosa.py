"""PyTorch 前端：通过 torch.fx 捕获计算图，复用 TosaEmitter 发射 MLIR TOSA Dialect。"""
from __future__ import annotations
import argparse
import operator
import sys
from pathlib import Path
from typing import Dict
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.fx import symbolic_trace

# 允许导入同目录 tosa_emitter 以及 models/export_models.py 中的 MiniMLP
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "models"))

from export_models import MiniMLP
from tosa_emitter import SSAValue, TosaEmitter


def compile_pytorch_to_tosa(
    model: nn.Module,
    example_input: torch.Tensor,
    func_name: str = "forward",
) -> str:
    model = model.eval()
    gm = symbolic_trace(model)
    em = TosaEmitter(func_name=func_name)
    env: Dict[str, SSAValue] = {}
    outputs = []

    for node in gm.graph.nodes:
        if node.op == "placeholder":
            env[node.name] = em.add_input(tuple(int(d) for d in example_input.shape))

        elif node.op == "call_module":
            mod = gm.get_submodule(node.target)
            x = env[node.args[0].name]
            if isinstance(mod, nn.Linear):
                w = mod.weight.detach().numpy().astype(np.float32)
                b = mod.bias.detach().numpy().astype(np.float32) if mod.bias is not None else None
                env[node.name] = em.linear(x, w, b)
            elif isinstance(mod, nn.ReLU):
                env[node.name] = em.relu(x)
            else:
                raise NotImplementedError(f"Unsupported nn.Module: {type(mod).__name__}")

        elif node.op == "call_function":
            fn = node.target
            if fn in (torch.add, operator.add):
                env[node.name] = em.add(env[node.args[0].name], env[node.args[1].name])
            elif fn in (torch.matmul, operator.matmul):
                env[node.name] = em.matmul_2d(env[node.args[0].name], env[node.args[1].name])
            elif fn in (F.relu, torch.relu):
                env[node.name] = em.relu(env[node.args[0].name])
            else:
                raise NotImplementedError(f"Unsupported FX function: {fn}")

        elif node.op == "output":
            ret = node.args[0]
            if isinstance(ret, (tuple, list)):
                outputs = [env[r.name] for r in ret]
            else:
                outputs = [env[ret.name]]

        else:
            raise NotImplementedError(f"Unsupported FX node op: {node.op}")

    return em.build_module(outputs, comment=f"Generated from PyTorch FX: {model.__class__.__name__}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--state", type=Path, required=True)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    model = MiniMLP()
    model.load_state_dict(torch.load(args.state, map_location="cpu", weights_only=True))
    x = torch.from_numpy(np.load(args.input).astype(np.float32))

    mlir = compile_pytorch_to_tosa(model, x)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(mlir, encoding="utf-8")
    print(f"[pytorch_to_tosa] wrote {args.out} ({len(mlir.splitlines())} lines)")


if __name__ == "__main__":
    main()
