"""导出一个真实的 2 层 MLP 模型（PyTorch state_dict + ONNX opset 17 + 黄金参考输出）。"""
from pathlib import Path
import numpy as np
import torch
import torch.nn as nn
import onnx
import onnxruntime as ort


class MiniMLP(nn.Module):
    """Linear(4->8) -> ReLU -> Linear(8->3)"""

    def __init__(self) -> None:
        super().__init__()
        self.fc1 = nn.Linear(4, 8, bias=True)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(8, 3, bias=True)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.fc1(x)
        x = self.relu(x)
        x = self.fc2(x)
        return x


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    art = root / "artifacts"
    art.mkdir(parents=True, exist_ok=True)

    torch.manual_seed(42)
    model = MiniMLP().eval()

    x_np = np.array([[0.5, -1.2, 0.8, 1.5]], dtype=np.float32)
    x_pt = torch.from_numpy(x_np)

    with torch.no_grad():
        y_pt = model(x_pt).numpy().astype(np.float32)

    state_path = art / "mini_mlp_state.pt"
    onnx_path = art / "mini_mlp.onnx"
    torch.save(model.state_dict(), state_path)

    torch.onnx.export(
        model,
        x_pt,
        str(onnx_path),
        input_names=["x"],
        output_names=["y"],
        opset_version=17,
        dynamo=False,
    )

    onnx_model = onnx.load(str(onnx_path))
    onnx.checker.check_model(onnx_model)

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    y_ort = sess.run(["y"], {"x": x_np})[0].astype(np.float32)

    np.save(art / "input.npy", x_np)
    np.save(art / "golden_pytorch.npy", y_pt)
    np.save(art / "golden_ort.npy", y_ort)

    print("=== Exported MiniMLP ===")
    print(f"state_dict : {state_path}")
    print(f"onnx model : {onnx_path} (opset {onnx_model.opset_import[0].version})")
    print("ONNX nodes :", [f"{n.op_type}({list(n.input)} -> {list(n.output)})" for n in onnx_model.graph.node])
    print("ONNX inits :", [(i.name, list(i.dims)) for i in onnx_model.graph.initializer])
    print(f"input      : {x_np.tolist()}")
    print(f"PyTorch y  : {y_pt.tolist()}")
    print(f"ORT     y  : {y_ort.tolist()}")
    print(f"|PT - ORT| : {float(np.max(np.abs(y_pt - y_ort))):.3e}")


if __name__ == "__main__":
    main()
