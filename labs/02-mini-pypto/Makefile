# Learn-Compiler Lab 02: mini-pypto (TableGen Dialect -> Linalg -> Transform Tiling -> LLVM)
OPT := build/mini-pypto-opt
ART := artifacts
PY  := python3 -B
NUMPY_PY := $(shell [ -x ../01-mini-model-compiler/.venv/bin/python ] && echo ../01-mini-model-compiler/.venv/bin/python -B || echo python3 -B)

TO_LLVM := \
  --convert-linalg-to-loops \
  --convert-scf-to-cf \
  --expand-strided-metadata \
  --lower-affine \
  --finalize-memref-to-llvm \
  --convert-arith-to-llvm \
  --convert-func-to-llvm \
  --convert-cf-to-llvm \
  --reconcile-unrealized-casts

.PHONY: all build-opt emit opt compile bench run clean

all: run

build-opt:
	cmake -S . -B build -G Ninja \
	  -DMLIR_DIR=/usr/lib/llvm-19/lib/cmake/mlir \
	  -DCMAKE_BUILD_TYPE=Release
	cmake --build build -j$$(nproc)

emit:
	mkdir -p $(ART)
	$(PY) frontend/mini_pypto.py --out $(ART)/01_pypto_raw.mlir

opt:
	$(OPT) $(ART)/01_pypto_raw.mlir --pypto-core-schedule > $(ART)/01b_unfused_scheduled.mlir
	$(OPT) $(ART)/01_pypto_raw.mlir --pypto-fusion > $(ART)/02_fused.mlir
	$(OPT) $(ART)/02_fused.mlir --pypto-core-schedule > $(ART)/03_scheduled.mlir
	$(OPT) $(ART)/03_scheduled.mlir --pypto-double-buffer > $(ART)/04_double_buffered.mlir

compile:
	# 1) 未融合基线: pypto -> linalg -> 官方自动降级 -> lib_unfused.so
	$(OPT) $(ART)/01_pypto_raw.mlir --pypto-to-linalg > $(ART)/unfused_linalg.mlir
	mlir-opt-19 $(ART)/unfused_linalg.mlir $(TO_LLVM) > $(ART)/unfused_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/unfused_llvm.mlir -o $(ART)/unfused.ll
	clang++-19 -O2 -shared -fPIC $(ART)/unfused.ll -o $(ART)/lib_unfused.so

	# 2) PyPTO 融合版: pypto -> linalg -> Transform 自动分块 [64,64,64] + i-k-j -> 官方自动降级 -> lib_pypto_fused.so
	$(OPT) $(ART)/04_double_buffered.mlir --pypto-to-linalg > $(ART)/fused_linalg.mlir
	mlir-opt-19 $(ART)/fused_linalg.mlir \
	  --transform-preload-library="transform-library-paths=schedule_tile.mlir" \
	  --transform-interpreter \
	  --test-transform-dialect-erase-schedule > $(ART)/fused_tiled_linalg.mlir
	mlir-opt-19 $(ART)/fused_tiled_linalg.mlir $(TO_LLVM) > $(ART)/fused_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/fused_llvm.mlir -o $(ART)/fused.ll
	clang++-19 -O2 -shared -fPIC $(ART)/fused.ll -o $(ART)/lib_pypto_fused.so

bench:
	$(NUMPY_PY) runtime/bench_and_verify.py \
	  --unfused-so $(ART)/lib_unfused.so \
	  --fused-so $(ART)/lib_pypto_fused.so \
	  --iters 15

run: build-opt emit opt compile bench

clean:
	rm -rf build $(ART)
