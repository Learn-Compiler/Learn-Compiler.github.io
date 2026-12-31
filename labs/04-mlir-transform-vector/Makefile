# Learn-Compiler Lab 04: Transform Dialect (Tiling + Automatic Vectorization) in MLIR 19
ART := artifacts
PY  := $(shell [ -x ../01-mini-model-compiler/.venv/bin/python ] && echo ../01-mini-model-compiler/.venv/bin/python -B || echo python3 -B)

TO_LLVM := \
  --convert-vector-to-scf \
  --lower-vector-multi-reduction \
  --convert-vector-to-llvm \
  --convert-scf-to-cf \
  --expand-strided-metadata \
  --lower-affine \
  --finalize-memref-to-llvm \
  --convert-arith-to-llvm \
  --convert-func-to-llvm \
  --convert-cf-to-llvm \
  --reconcile-unrealized-casts

.PHONY: all scalar transform vector bench run clean

all: run

scalar:
	mkdir -p $(ART)
	mlir-opt-19 01_scalar_matmul.mlir --convert-linalg-to-loops $(TO_LLVM) > $(ART)/scalar_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/scalar_llvm.mlir -o $(ART)/scalar.ll
	clang++-19 -O2 -shared -fPIC $(ART)/scalar.ll -o $(ART)/lib_scalar.so

transform:
	mkdir -p $(ART)
	mlir-opt-19 02_transform_matmul.mlir \
	  --transform-interpreter \
	  --test-transform-dialect-erase-schedule > $(ART)/02_transformed.mlir
	mlir-opt-19 $(ART)/02_transformed.mlir --convert-linalg-to-loops $(TO_LLVM) > $(ART)/transform_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/transform_llvm.mlir -o $(ART)/transform.ll
	clang++-19 -O2 -shared -fPIC $(ART)/transform.ll -o $(ART)/lib_transform_tiled.so

vector:
	mkdir -p $(ART)
	mlir-opt-19 03_transform_vector_matmul.mlir \
	  --transform-interpreter \
	  --test-transform-dialect-erase-schedule > $(ART)/03_auto_vectorized.mlir
	mlir-opt-19 $(ART)/03_auto_vectorized.mlir $(TO_LLVM) > $(ART)/vector_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/vector_llvm.mlir -o $(ART)/vector.ll
	clang++-19 -O2 -mavx2 -mfma -shared -fPIC $(ART)/vector.ll -o $(ART)/lib_vector_avx2.so

bench:
	$(PY) bench_and_verify.py

run: scalar transform vector bench

clean:
	rm -rf $(ART)
