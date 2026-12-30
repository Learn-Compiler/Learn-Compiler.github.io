"""串联 MLIR 19.1.7 渐进式降级流水线，逐层保存中间 IR 并生成原生 .so。"""
from __future__ import annotations
import argparse
import shutil
import subprocess
from pathlib import Path


def run_step(stage: str, cmd: list[str], out_path: Path | None = None) -> None:
    print(f"[{stage}] $ {' '.join(cmd)}")
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if res.stderr.strip():
        for line in res.stderr.strip().splitlines():
            print(f"    {line}")
    if res.returncode != 0:
        raise RuntimeError(f"Stage '{stage}' failed (exit {res.returncode})")
    if out_path is not None:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if not out_path.exists() or res.stdout:
            out_path.write_text(res.stdout, encoding="utf-8")
        lines = len(out_path.read_text(encoding="utf-8").splitlines())
        print(f"    -> {out_path.name} ({lines} lines)")


def compile_pipeline(input_mlir: Path, out_dir: Path, name: str, mini_opt: Path | None) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)

    s1 = out_dir / "01_tosa.mlir"
    shutil.copy2(input_mlir, s1)
    print(f"[01_tosa] -> {s1.name} ({len(s1.read_text(encoding='utf-8').splitlines())} lines)")

    s2 = out_dir / "02_tosa_opt.mlir"
    if mini_opt is not None and mini_opt.exists():
        run_step(
            "02_tosa_opt",
            [str(mini_opt), str(s1), "--mini-model-summary", "--canonicalize"],
            out_path=s2,
        )
    else:
        run_step("02_tosa_opt", ["mlir-opt-19", str(s1), "--canonicalize"], out_path=s2)

    s3 = out_dir / "03_linalg.mlir"
    run_step(
        "03_linalg",
        [
            "mlir-opt-19",
            str(s2),
            "--pass-pipeline=builtin.module(func.func(tosa-to-linalg-named,tosa-to-linalg,tosa-to-tensor,tosa-to-arith))",
        ],
        out_path=s3,
    )

    s4 = out_dir / "04_bufferized.mlir"
    run_step(
        "04_bufferized",
        [
            "mlir-opt-19",
            str(s3),
            "--empty-tensor-to-alloc-tensor",
            "--one-shot-bufferize=bufferize-function-boundaries allow-unknown-ops function-boundary-type-conversion=identity-layout-map",
            "--convert-bufferization-to-memref",
        ],
        out_path=s4,
    )

    s5 = out_dir / "05_scf_loops.mlir"
    run_step(
        "05_scf_loops",
        ["mlir-opt-19", str(s4), "--convert-linalg-to-loops"],
        out_path=s5,
    )

    s6 = out_dir / "06_llvm.mlir"
    run_step(
        "06_llvm",
        [
            "mlir-opt-19",
            str(s5),
            "--convert-scf-to-cf",
            "--expand-strided-metadata",
            "--lower-affine",
            "--finalize-memref-to-llvm",
            "--convert-arith-to-llvm",
            "--convert-func-to-llvm",
            "--convert-cf-to-llvm",
            "--reconcile-unrealized-casts",
        ],
        out_path=s6,
    )

    s7 = out_dir / "07_model.ll"
    run_step(
        "07_llvmir",
        ["mlir-translate-19", "--mlir-to-llvmir", str(s6), "-o", str(s7)],
    )
    print(f"    -> {s7.name} ({len(s7.read_text(encoding='utf-8').splitlines())} lines)")

    s8 = out_dir / f"libmodel_{name}.so"
    run_step(
        "08_native_so",
        ["clang++-19", "-O2", "-shared", "-fPIC", str(s7), "-o", str(s8)],
    )
    print(f"    -> {s8.name} ({s8.stat().st_size} bytes)")
    return s8


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-mlir", type=Path, required=True)
    parser.add_argument("--out-dir", type=Path, required=True)
    parser.add_argument("--name", type=str, required=True)
    parser.add_argument("--mini-opt", type=Path, default=None)
    args = parser.parse_args()

    compile_pipeline(args.input_mlir, args.out_dir, args.name, args.mini_opt)


if __name__ == "__main__":
    main()
