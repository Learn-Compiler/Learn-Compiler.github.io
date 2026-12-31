"""验证两份由纯高层 FP32 Linalg 自动降级的 .so（FP32 基线 vs 自动插入 quant QDQ 后降级的 INT8）。"""
from __future__ import annotations
import ctypes
import time
from pathlib import Path
import numpy as np


def make_mr2d():
    class MR2D(ctypes.Structure):
        _fields_ = [
            ("allocated", ctypes.POINTER(ctypes.c_float)),
            ("aligned", ctypes.POINTER(ctypes.c_float)),
            ("offset", ctypes.c_int64),
            ("sizes", ctypes.c_int64 * 2),
            ("strides", ctypes.c_int64 * 2),
        ]
    return MR2D


def make_mr1d():
    class MR1D(ctypes.Structure):
        _fields_ = [
            ("allocated", ctypes.POINTER(ctypes.c_float)),
            ("aligned", ctypes.POINTER(ctypes.c_float)),
            ("offset", ctypes.c_int64),
            ("sizes", ctypes.c_int64 * 1),
            ("strides", ctypes.c_int64 * 1),
        ]
    return MR1D


MR2D = make_mr2d()
MR1D = make_mr1d()


def to_2d(arr: np.ndarray) -> MR2D:
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    return MR2D(ptr, ptr, 0, (ctypes.c_int64 * 2)(*arr.shape), (ctypes.c_int64 * 2)(arr.shape[1], 1))


def to_1d(arr: np.ndarray) -> MR1D:
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    return MR1D(ptr, ptr, 0, (ctypes.c_int64 * 1)(arr.shape[0]), (ctypes.c_int64 * 1)(1))


def cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    af, bf = a.ravel().astype(np.float64), b.ravel().astype(np.float64)
    return float(np.dot(af, bf) / (np.linalg.norm(af) * np.linalg.norm(bf) + 1e-12))


def call_and_bench(so_path: Path, args, libc_free, warmup=3, iters=20):
    lib = ctypes.CDLL(str(so_path))
    fn = lib._mlir_ciface_mlp
    fn.argtypes = [
        ctypes.POINTER(MR2D), ctypes.POINTER(MR2D), ctypes.POINTER(MR2D),
        ctypes.POINTER(MR1D), ctypes.POINTER(MR2D), ctypes.POINTER(MR1D),
    ]
    fn.restype = None

    def invoke():
        out_d = MR2D()
        fn(ctypes.byref(out_d), *[ctypes.byref(a) for a in args])
        return out_d

    for _ in range(warmup):
        od = invoke()
        if od.allocated:
            libc_free(ctypes.cast(od.allocated, ctypes.c_void_p))

    t0 = time.perf_counter()
    last_out = None
    for i in range(iters):
        od = invoke()
        if i == iters - 1:
            r, c = int(od.sizes[0]), int(od.sizes[1])
            last_out = np.empty((r, c), dtype=np.float32)
            for rr in range(r):
                for cc in range(c):
                    last_out[rr, cc] = od.aligned[od.offset + rr * od.strides[0] + cc * od.strides[1]]
        if od.allocated:
            libc_free(ctypes.cast(od.allocated, ctypes.c_void_p))
    t1 = time.perf_counter()
    return last_out, (t1 - t0) * 1000.0 / iters


def main() -> None:
    art = Path(__file__).resolve().parent.parent / "artifacts"
    libc = ctypes.CDLL("libc.so.6")
    libc.free.argtypes = [ctypes.c_void_p]

    x = np.ascontiguousarray(np.load(art / "x_test.npy"))
    w1 = np.ascontiguousarray(np.load(art / "w1_fp32.npy"))
    w2 = np.ascontiguousarray(np.load(art / "w2_fp32.npy"))
    w1q = np.load(art / "w1_q.npy")
    w2q = np.load(art / "w2_q.npy")
    b1 = np.ascontiguousarray(np.load(art / "b1.npy"))
    b2 = np.ascontiguousarray(np.load(art / "b2.npy"))
    golden = np.load(art / "golden_fp32.npy")

    args = [to_2d(x), to_2d(w1), to_1d(b1), to_2d(w2), to_1d(b2)]
    y_fp, t_fp = call_and_bench(art / "lib_fp32.so", args, libc.free)
    y_i8, t_i8 = call_and_bench(art / "lib_int8.so", args, libc.free)

    cos_fp = cosine_sim(y_fp, golden)
    cos_i8 = cosine_sim(y_i8, golden)
    err_fp = float(np.max(np.abs(y_fp - golden)))
    err_i8 = float(np.max(np.abs(y_i8 - golden)))

    fp_kib = (w1.nbytes + w2.nbytes) / 1024.0
    i8_kib = (w1q.nbytes + w2q.nbytes) / 1024.0

    print("=== 真实 MLIR quant 方言自动 QDQ 量化与自动降级实测 (128->256->64, B=16) ===")
    print(f"  [FP32 auto] weights={fp_kib:6.2f} KiB | cosine={cos_fp:.6f} | max_err={err_fp:.3e} | avg={t_fp:.3f} ms")
    print(f"  [INT8 QDQ ] weights={i8_kib:6.2f} KiB | cosine={cos_i8:.6f} | max_err={err_i8:.3e} | avg={t_i8:.3f} ms")
    print(f"  权重压缩比 : {fp_kib / i8_kib:.2f}x (offline quantized storage)")
    if cos_i8 < 0.995 or err_fp >= 1e-4:
        print("  Result: FAIL")
        raise SystemExit(1)
    print("  Result: PASS")


if __name__ == "__main__":
    main()
