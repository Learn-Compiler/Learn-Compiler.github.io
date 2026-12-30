"""对比 lib_unfused.so 与 lib_pypto_fused.so 的数值精度、真实 CPU 耗时与访存模型指标。"""
from __future__ import annotations
import argparse
import ctypes
import time
from pathlib import Path
import numpy as np


class MemRef2DF32(ctypes.Structure):
    _fields_ = [
        ("allocated", ctypes.POINTER(ctypes.c_float)),
        ("aligned", ctypes.POINTER(ctypes.c_float)),
        ("offset", ctypes.c_int64),
        ("sizes", ctypes.c_int64 * 2),
        ("strides", ctypes.c_int64 * 2),
    ]


def to_memref(arr: np.ndarray) -> MemRef2DF32:
    assert arr.dtype == np.float32 and arr.ndim == 2 and arr.flags["C_CONTIGUOUS"]
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    r, c = arr.shape
    return MemRef2DF32(ptr, ptr, 0, (ctypes.c_int64 * 2)(r, c), (ctypes.c_int64 * 2)(c, 1))


def load_fn(so_path: Path):
    lib = ctypes.CDLL(str(so_path))
    fn = lib._mlir_ciface_linear_relu
    p = ctypes.POINTER(MemRef2DF32)
    fn.argtypes = [p, p, p, p]
    fn.restype = None
    return fn


def bench(fn, a_m, b_m, bias_m, out_m, warmup: int = 3, iters: int = 15) -> float:
    for _ in range(warmup):
        fn(ctypes.byref(a_m), ctypes.byref(b_m), ctypes.byref(bias_m), ctypes.byref(out_m))
    t0 = time.perf_counter()
    for _ in range(iters):
        fn(ctypes.byref(a_m), ctypes.byref(b_m), ctypes.byref(bias_m), ctypes.byref(out_m))
    t1 = time.perf_counter()
    return (t1 - t0) * 1000.0 / iters


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--unfused-so", type=Path, required=True)
    parser.add_argument("--fused-so", type=Path, required=True)
    parser.add_argument("--iters", type=int, default=15)
    args = parser.parse_args()

    rng = np.random.default_rng(42)
    A = np.ascontiguousarray(rng.standard_normal((256, 256), dtype=np.float32))
    B = np.ascontiguousarray(rng.standard_normal((256, 256), dtype=np.float32))
    Bias = np.ascontiguousarray(rng.standard_normal((1, 256), dtype=np.float32))
    out_unfused = np.zeros((256, 256), dtype=np.float32)
    out_fused = np.zeros((256, 256), dtype=np.float32)

    golden = np.maximum(A @ B + Bias, 0.0).astype(np.float32)

    a_m, b_m, bias_m = to_memref(A), to_memref(B), to_memref(Bias)
    ou_m, of_m = to_memref(out_unfused), to_memref(out_fused)

    fn_unfused = load_fn(args.unfused_so)
    fn_fused = load_fn(args.fused_so)

    ms_unfused = bench(fn_unfused, a_m, b_m, bias_m, ou_m, iters=args.iters)
    ms_fused = bench(fn_fused, a_m, b_m, bias_m, of_m, iters=args.iters)

    err_unfused = float(np.max(np.abs(out_unfused - golden)))
    err_fused = float(np.max(np.abs(out_fused - golden)))
    speedup = ms_unfused / ms_fused if ms_fused > 0 else 0.0

    # 理论 GM 访存（基于 Pass 消除 2 组 256x256 f32 中间矩阵的读写）
    mat_bytes = 256 * 256 * 4  # 256 KiB
    bias_bytes = 256 * 4       # 1 KiB
    gm_unfused = mat_bytes * 7 + bias_bytes   # A,B,Out + tmp_mm(W+R) + tmp_add(W+R)
    gm_fused = mat_bytes * 3 + bias_bytes     # A,B,Out only
    flops = 2 * 256 * 256 * 256 + 2 * 256 * 256

    print("=== mini-pypto 端到端精度与性能对比 (256x256 f32, tile=64x64) ===")
    print(f"  [Unfused] max_abs_err = {err_unfused:.3e} | avg = {ms_unfused:.3f} ms | GM = {gm_unfused/1024:.0f} KiB | AI = {flops/gm_unfused:.2f} FLOPs/B")
    print(f"  [Fused]   max_abs_err = {err_fused:.3e} | avg = {ms_fused:.3f} ms | GM = {gm_fused/1024:.0f} KiB | AI = {flops/gm_fused:.2f} FLOPs/B")
    print(f"  GM 流量降幅 : {(1 - gm_fused / gm_unfused) * 100:.1f}% ({gm_unfused/1024:.0f} KiB -> {gm_fused/1024:.0f} KiB)")
    print(f"  CPU 实测加速比: {speedup:.2f}x  (iters={args.iters}, clang++-19 -O2)")

    if err_unfused >= 1e-4 or err_fused >= 1e-4:
        print("  Result: FAIL")
        raise SystemExit(1)
    print("  Result: PASS")


if __name__ == "__main__":
    main()
