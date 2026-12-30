"""对比 Naive Attention 与 FlashAttention (MLIR 原生 .so) 与 PyTorch SDPA 的精度、内存与耗时。"""
from __future__ import annotations
import argparse
import ctypes
import time
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F


class MemRef2DF32(ctypes.Structure):
    _fields_ = [
        ("allocated", ctypes.POINTER(ctypes.c_float)),
        ("aligned", ctypes.POINTER(ctypes.c_float)),
        ("offset", ctypes.c_int64),
        ("sizes", ctypes.c_int64 * 2),
        ("strides", ctypes.c_int64 * 2),
    ]


def to_memref(arr: np.ndarray) -> MemRef2DF32:
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    return MemRef2DF32(ptr, ptr, 0, (ctypes.c_int64 * 2)(*arr.shape), (ctypes.c_int64 * 2)(arr.shape[1], 1))


def load_fn(so_path: Path, symbol: str):
    lib = ctypes.CDLL(str(so_path))
    fn = getattr(lib, symbol)
    p = ctypes.POINTER(MemRef2DF32)
    fn.argtypes = [p, p, p, p]
    fn.restype = None
    return fn


def bench(fn, qm, km, vm, om, warmup: int = 3, iters: int = 15) -> float:
    for _ in range(warmup):
        fn(ctypes.byref(qm), ctypes.byref(km), ctypes.byref(vm), ctypes.byref(om))
    t0 = time.perf_counter()
    for _ in range(iters):
        fn(ctypes.byref(qm), ctypes.byref(km), ctypes.byref(vm), ctypes.byref(om))
    t1 = time.perf_counter()
    return (t1 - t0) * 1000.0 / iters


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--naive-so", type=Path, required=True)
    parser.add_argument("--flash-so", type=Path, required=True)
    args = parser.parse_args()

    rng = np.random.default_rng(7)
    S, D, Br, Bc = 256, 64, 32, 32
    Q = np.ascontiguousarray(rng.standard_normal((S, D), dtype=np.float32))
    K = np.ascontiguousarray(rng.standard_normal((S, D), dtype=np.float32))
    V = np.ascontiguousarray(rng.standard_normal((S, D), dtype=np.float32))
    O_naive = np.zeros((S, D), dtype=np.float32)
    O_flash = np.zeros((S, D), dtype=np.float32)

    with torch.no_grad():
        golden = F.scaled_dot_product_attention(
            torch.from_numpy(Q).unsqueeze(0).unsqueeze(0),
            torch.from_numpy(K).unsqueeze(0).unsqueeze(0),
            torch.from_numpy(V).unsqueeze(0).unsqueeze(0),
        ).squeeze(0).squeeze(0).numpy().astype(np.float32)

    qm, km, vm = to_memref(Q), to_memref(K), to_memref(V)
    fn_naive = load_fn(args.naive_so, "_mlir_ciface_naive_attention")
    fn_flash = load_fn(args.flash_so, "_mlir_ciface_flash_attention")

    t_naive = bench(fn_naive, qm, km, vm, to_memref(O_naive))
    t_flash = bench(fn_flash, qm, km, vm, to_memref(O_flash))

    err_naive = float(np.max(np.abs(O_naive - golden)))
    err_flash = float(np.max(np.abs(O_flash - golden)))
    err_nf = float(np.max(np.abs(O_naive - O_flash)))

    naive_buf_kib = (2 * S * S * 4) / 1024.0                # scores + probs
    flash_buf_kib = ((Br * Bc + 2 * Br + Br * D) * 4) / 1024.0  # s_tile + m_i + l_i + o_tile

    print(f"=== Attention 精度、中间内存与耗时对比 (S={S}, D={D}, Br={Br}, Bc={Bc}) ===")
    print(f"  [Naive] max_abs_err = {err_naive:.3e} | intermediate = {naive_buf_kib:.2f} KiB | avg = {t_naive:.3f} ms")
    print(f"  [Flash] max_abs_err = {err_flash:.3e} | intermediate = {flash_buf_kib:.2f} KiB | avg = {t_flash:.3f} ms")
    print(f"  |Naive - Flash|     = {err_nf:.3e}")
    print(f"  中间缓冲压缩比       : {naive_buf_kib / flash_buf_kib:.1f}x ({naive_buf_kib:.0f} KiB -> {flash_buf_kib:.2f} KiB)")
    print(f"  分数块(S vs s_tile) : {(S*S)/(Br*Bc):.0f}x (256 KiB -> 4 KiB)")
    print(f"  CPU 耗时比          : {t_naive / t_flash:.2f}x")
    if err_naive >= 1e-4 or err_flash >= 1e-4:
        print("  Result: FAIL")
        raise SystemExit(1)
    print("  Result: PASS")


if __name__ == "__main__":
    main()
