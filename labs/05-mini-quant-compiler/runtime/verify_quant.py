"""对比 lib_fp32.so 与 lib_int8.so 的权重体积、余弦相似度、最大误差与真实 CPU 延迟。"""
from __future__ import annotations
import ctypes
import time
from pathlib import Path
import numpy as np


def make_memref_2d(ctype):
    class MR2D(ctypes.Structure):
        _fields_ = [
            ("allocated", ctypes.POINTER(ctype)),
            ("aligned", ctypes.POINTER(ctype)),
            ("offset", ctypes.c_int64),
            ("sizes", ctypes.c_int64 * 2),
            ("strides", ctypes.c_int64 * 2),
        ]
    return MR2D


def make_memref_1d(ctype):
    class MR1D(ctypes.Structure):
        _fields_ = [
            ("allocated", ctypes.POINTER(ctype)),
            ("aligned", ctypes.POINTER(ctype)),
            ("offset", ctypes.c_int64),
            ("sizes", ctypes.c_int64 * 1),
            ("strides", ctypes.c_int64 * 1),
        ]
    return MR1D


MR2DF32 = make_memref_2d(ctypes.c_float)
MR2DI8 = make_memref_2d(ctypes.c_int8)
MR1DF32 = make_memref_1d(ctypes.c_float)


def to_2d(arr: np.ndarray, cls, ctype):
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctype))
    return cls(ptr, ptr, 0, (ctypes.c_int64 * 2)(*arr.shape), (ctypes.c_int64 * 2)(arr.shape[1], 1))


def to_1d(arr: np.ndarray):
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    return MR1DF32(ptr, ptr, 0, (ctypes.c_int64 * 1)(arr.shape[0]), (ctypes.c_int64 * 1)(1))


def cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    af, bf = a.ravel().astype(np.float64), b.ravel().astype(np.float64)
    return float(np.dot(af, bf) / (np.linalg.norm(af) * np.linalg.norm(bf) + 1e-12))


def bench(fn, args, warmup=5, iters=30) -> float:
    refs = [ctypes.byref(a) for a in args]
    for _ in range(warmup):
        fn(*refs)
    t0 = time.perf_counter()
    for _ in range(iters):
        fn(*refs)
    t1 = time.perf_counter()
    return (t1 - t0) * 1000.0 / iters


def main() -> None:
    art = Path(__file__).resolve().parent.parent / "artifacts"
    x = np.load(art / "x_test.npy")
    xq = np.load(art / "x_q.npy")
    w1 = np.load(art / "w1_fp32.npy")
    w2 = np.load(art / "w2_fp32.npy")
    w1q = np.load(art / "w1_q.npy")
    w2q = np.load(art / "w2_q.npy")
    b1 = np.load(art / "b1.npy")
    b2 = np.load(art / "b2.npy")
    golden = np.load(art / "golden_fp32.npy")

    y_fp = np.zeros_like(golden)
    y_i8 = np.zeros_like(golden)

    lib_fp = ctypes.CDLL(str(art / "lib_fp32.so"))
    fn_fp = lib_fp._mlir_ciface_mlp_fp32
    fn_fp.argtypes = [
        ctypes.POINTER(MR2DF32), ctypes.POINTER(MR2DF32), ctypes.POINTER(MR1DF32),
        ctypes.POINTER(MR2DF32), ctypes.POINTER(MR1DF32), ctypes.POINTER(MR2DF32),
    ]
    fn_fp.restype = None

    lib_i8 = ctypes.CDLL(str(art / "lib_int8.so"))
    fn_i8 = lib_i8._mlir_ciface_mlp_int8
    fn_i8.argtypes = [
        ctypes.POINTER(MR2DI8), ctypes.POINTER(MR2DI8), ctypes.POINTER(MR1DF32),
        ctypes.POINTER(MR2DI8), ctypes.POINTER(MR1DF32), ctypes.POINTER(MR2DF32),
    ]
    fn_i8.restype = None

    fp_args = [
        to_2d(x, MR2DF32, ctypes.c_float), to_2d(w1, MR2DF32, ctypes.c_float), to_1d(b1),
        to_2d(w2, MR2DF32, ctypes.c_float), to_1d(b2), to_2d(y_fp, MR2DF32, ctypes.c_float),
    ]
    i8_args = [
        to_2d(xq, MR2DI8, ctypes.c_int8), to_2d(w1q, MR2DI8, ctypes.c_int8), to_1d(b1),
        to_2d(w2q, MR2DI8, ctypes.c_int8), to_1d(b2), to_2d(y_i8, MR2DF32, ctypes.c_float),
    ]

    t_fp = bench(fn_fp, fp_args)
    t_i8 = bench(fn_i8, i8_args)

    cos_fp = cosine_sim(y_fp, golden)
    cos_i8 = cosine_sim(y_i8, golden)
    err_fp = float(np.max(np.abs(y_fp - golden)))
    err_i8 = float(np.max(np.abs(y_i8 - golden)))

    fp_w_kib = (w1.nbytes + w2.nbytes) / 1024.0
    i8_w_kib = (w1q.nbytes + w2q.nbytes) / 1024.0

    print("=== FP32 vs INT8 PTQ 量化编译器实测报告 (128->256->64, B=16) ===")
    print(f"  [FP32] weights = {fp_w_kib:6.2f} KiB | cosine = {cos_fp:.6f} | max_err = {err_fp:.3e} | avg = {t_fp:.3f} ms")
    print(f"  [INT8] weights = {i8_w_kib:6.2f} KiB | cosine = {cos_i8:.6f} | max_err = {err_i8:.3e} | avg = {t_i8:.3f} ms")
    print(f"  权重压缩比 : {fp_w_kib / i8_w_kib:.2f}x")
    print(f"  CPU 耗时比 : {t_fp / t_i8:.2f}x")
    if cos_i8 < 0.995 or err_fp >= 1e-4:
        print("  Result: FAIL")
        raise SystemExit(1)
    print("  Result: PASS")


if __name__ == "__main__":
    main()
