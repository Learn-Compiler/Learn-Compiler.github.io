"""通过 ctypes 构造 MLIR MemRef 2D 描述符调用编译出的原生 .so，并与 PyTorch / ORT 对拍。"""
from __future__ import annotations
import argparse
import ctypes
from pathlib import Path
import numpy as np


class MemRef2DF32(ctypes.Structure):
    """对应 MLIR llvm.emit_c_interface 约定：
    struct StridedMemRefType<float, 2> {
      float *allocated;
      float *aligned;
      int64_t offset;
      int64_t sizes[2];
      int64_t strides[2];
    };
    """

    _fields_ = [
        ("allocated", ctypes.POINTER(ctypes.c_float)),
        ("aligned", ctypes.POINTER(ctypes.c_float)),
        ("offset", ctypes.c_int64),
        ("sizes", ctypes.c_int64 * 2),
        ("strides", ctypes.c_int64 * 2),
    ]


def to_memref_2d(arr: np.ndarray) -> MemRef2DF32:
    assert arr.dtype == np.float32 and arr.ndim == 2 and arr.flags["C_CONTIGUOUS"]
    ptr = arr.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
    rows, cols = arr.shape
    return MemRef2DF32(
        allocated=ptr,
        aligned=ptr,
        offset=0,
        sizes=(ctypes.c_int64 * 2)(rows, cols),
        strides=(ctypes.c_int64 * 2)(cols, 1),
    )


def call_compiled(so_path: Path, x: np.ndarray, libc_free) -> np.ndarray:
    lib = ctypes.CDLL(str(so_path))
    fn = lib._mlir_ciface_forward
    fn.argtypes = [ctypes.POINTER(MemRef2DF32), ctypes.POINTER(MemRef2DF32)]
    fn.restype = None

    out_desc = MemRef2DF32()
    in_desc = to_memref_2d(x)
    fn(ctypes.byref(out_desc), ctypes.byref(in_desc))

    rows, cols = int(out_desc.sizes[0]), int(out_desc.sizes[1])
    out = np.empty((rows, cols), dtype=np.float32)
    for r in range(rows):
        for c in range(cols):
            idx = out_desc.offset + r * out_desc.strides[0] + c * out_desc.strides[1]
            out[r, c] = out_desc.aligned[idx]

    # 释放由 MLIR alloc 生成的堆缓冲区
    if out_desc.allocated:
        libc_free(ctypes.cast(out_desc.allocated, ctypes.c_void_p))
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--so", type=Path, required=True)
    parser.add_argument("--label", type=str, required=True)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--golden-pt", type=Path, required=True)
    parser.add_argument("--golden-ort", type=Path, required=True)
    args = parser.parse_args()

    libc = ctypes.CDLL("libc.so.6")
    libc.free.argtypes = [ctypes.c_void_p]
    libc.free.restype = None

    x = np.ascontiguousarray(np.load(args.input).astype(np.float32))
    y_pt = np.load(args.golden_pt).astype(np.float32)
    y_ort = np.load(args.golden_ort).astype(np.float32)

    y_mlir = call_compiled(args.so, x, libc.free)
    err_pt = float(np.max(np.abs(y_mlir - y_pt)))
    err_ort = float(np.max(np.abs(y_mlir - y_ort)))

    status = "PASS" if (err_pt < 1e-5 and err_ort < 1e-5) else "FAIL"
    print(f"=== Verify [{args.label}] ({args.so.name}) ===")
    print(f"  input   : {x.tolist()}")
    print(f"  MLIR    : {y_mlir.tolist()}")
    print(f"  PyTorch : {y_pt.tolist()}  (max_abs_err = {err_pt:.3e})")
    print(f"  ORT     : {y_ort.tolist()}  (max_abs_err = {err_ort:.3e})")
    print(f"  Result  : {status}")
    if status != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
