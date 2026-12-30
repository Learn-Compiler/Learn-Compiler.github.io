"""导出 QuantMLP (128->256->64)，完成对称 per-tensor INT8 PTQ 校准，保存参数与黄金输出。"""
from __future__ import annotations
import json
from pathlib import Path
import numpy as np
import torch
import torch.nn as nn


class QuantMLP(nn.Module):
    def __init__(self) -> None:
        super().__init__()
        self.fc1 = nn.Linear(128, 256, bias=True)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(256, 64, bias=True)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.fc2(self.relu(self.fc1(x)))


def sym_scale(arr: np.ndarray) -> float:
    mx = float(np.max(np.abs(arr)))
    return mx / 127.0 if mx > 0 else 1.0


def quantize_i8(arr: np.ndarray, scale: float) -> np.ndarray:
    return np.clip(np.rint(arr / scale), -127, 127).astype(np.int8)


def main() -> None:
    art = Path(__file__).resolve().parent.parent / "artifacts"
    art.mkdir(parents=True, exist_ok=True)

    torch.manual_seed(42)
    model = QuantMLP().eval()

    rng = np.random.default_rng(42)
    x_cal = rng.standard_normal((64, 128), dtype=np.float32)
    x_test = np.ascontiguousarray(rng.standard_normal((16, 128), dtype=np.float32))

    with torch.no_grad():
        h_cal = model.relu(model.fc1(torch.from_numpy(x_cal))).numpy()
        y_golden = model(torch.from_numpy(x_test)).numpy().astype(np.float32)

    w1 = model.fc1.weight.detach().numpy().T.astype(np.float32).copy()  # (128, 256)
    b1 = model.fc1.bias.detach().numpy().astype(np.float32).copy()      # (256,)
    w2 = model.fc2.weight.detach().numpy().T.astype(np.float32).copy()  # (256, 64)
    b2 = model.fc2.bias.detach().numpy().astype(np.float32).copy()      # (64,)

    s_x = sym_scale(x_cal)
    s_w1 = sym_scale(w1)
    s_act1 = sym_scale(h_cal)
    s_w2 = sym_scale(w2)

    w1_q = np.ascontiguousarray(quantize_i8(w1, s_w1))
    w2_q = np.ascontiguousarray(quantize_i8(w2, s_w2))
    x_q = np.ascontiguousarray(quantize_i8(x_test, s_x))

    np.save(art / "x_test.npy", x_test)
    np.save(art / "x_q.npy", x_q)
    np.save(art / "w1_fp32.npy", np.ascontiguousarray(w1))
    np.save(art / "w2_fp32.npy", np.ascontiguousarray(w2))
    np.save(art / "w1_q.npy", w1_q)
    np.save(art / "w2_q.npy", w2_q)
    np.save(art / "b1.npy", np.ascontiguousarray(b1))
    np.save(art / "b2.npy", np.ascontiguousarray(b2))
    np.save(art / "golden_fp32.npy", y_golden)

    scales = {
        "s_x": s_x,
        "s_w1": s_w1,
        "s_act1": s_act1,
        "s_w2": s_w2,
        "m1": s_x * s_w1,
        "m2": s_act1 * s_w2,
        "inv_s_act1": 1.0 / s_act1,
    }
    (art / "scales.json").write_text(json.dumps(scales, indent=2), encoding="utf-8")

    fp32_w_bytes = w1.nbytes + w2.nbytes
    int8_w_bytes = w1_q.nbytes + w2_q.nbytes
    print("=== PTQ Calibration Summary (QuantMLP 128->256->64) ===")
    print(f"  s_x={s_x:.6f}, s_w1={s_w1:.6f}, s_act1={s_act1:.6f}, s_w2={s_w2:.6f}")
    print(f"  FP32 weights : {fp32_w_bytes/1024:.2f} KiB ({fp32_w_bytes} B)")
    print(f"  INT8 weights : {int8_w_bytes/1024:.2f} KiB ({int8_w_bytes} B)")
    print(f"  Compression  : {fp32_w_bytes/int8_w_bytes:.2f}x")


if __name__ == "__main__":
    main()
