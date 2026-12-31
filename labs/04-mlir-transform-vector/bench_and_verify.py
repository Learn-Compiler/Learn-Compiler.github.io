"""对比 Scalar vs Transform Tiled vs Explicit AVX2 Vector 三档 MatMul 的精度、耗时与汇编指令数。"""
from __future__ import annotations
import ctypes
import subprocess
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


def to_m(arr: np.ndarray) -> MemRef2DF32:
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    return MemRef2DF32(ptr, ptr, 0, (ctypes.c_int64 * 2)(*arr.shape), (ctypes.c_int64 * 2)(arr.shape[1], 1))


def bench(so_path: Path, sym: str, A, B, C, warmup=3, iters=20) -> float:
    lib = ctypes.CDLL(str(so_path))
    fn = getattr(lib, sym)
    p = ctypes.POINTER(MemRef2DF32)
    fn.argtypes = [p, p, p]
    fn.restype = None
    am, bm, cm = to_m(A), to_m(B), to_m(C)
    for _ in range(warmup):
        fn(ctypes.byref(am), ctypes.byref(bm), ctypes.byref(cm))
    t0 = time.perf_counter()
    for _ in range(iters):
        fn(ctypes.byref(am), ctypes.byref(bm), ctypes.byref(cm))
    t1 = time.perf_counter()
    return (t1 - t0) * 1000.0 / iters


def count_asm(so_path: Path) -> tuple[int, int]:
    asm = subprocess.run(["objdump", "-d", str(so_path)], stdout=subprocess.PIPE, text=True).stdout
    vfmadd = sum(1 for l in asm.splitlines() if "vfmadd" in l)
    ymm = sum(1 for l in asm.splitlines() if "%ymm" in l)
    return vfmadd, ymm


def main() -> None:
    art = Path(__file__).resolve().parent / "artifacts"
    rng = np.random.default_rng(123)
    A = np.ascontiguousarray(rng.standard_normal((256, 256), dtype=np.float32))
    B = np.ascontiguousarray(rng.standard_normal((256, 256), dtype=np.float32))
    golden = (A @ B).astype(np.float32)

    cases = [
        ("Scalar (linalg->loops)", art / "lib_scalar.so", "_mlir_ciface_matmul_scalar"),
        ("Transform Tiled (32x32x32 i-k-j)", art / "lib_transform_tiled.so", "_mlir_ciface_matmul_tiled"),
        ("Transform Auto-Vectorize (AVX2+FMA)", art / "lib_vector_avx2.so", "_mlir_ciface_matmul_vector"),
    ]

    print("=== 三档 MatMul 编译优化实测对比 (256x256 f32, iters=20) ===")
    base_ms = None
    for label, so, sym in cases:
        C = np.zeros((256, 256), dtype=np.float32)
        ms = bench(so, sym, A, B, C)
        err = float(np.max(np.abs(C - golden)))
        vfmadd, ymm = count_asm(so)
        if base_ms is None:
            base_ms = ms
        sp = base_ms / ms
        print(f"  [{label:34s}] {ms:6.3f} ms | {sp:5.2f}x | err={err:.3e} | vfmadd={vfmadd:2d} | ymm_lines={ymm:2d}")
        if err >= 1e-4:
            print("  Result: FAIL")
            raise SystemExit(1)
    print("  Result: PASS")


if __name__ == "__main__":
    main()
