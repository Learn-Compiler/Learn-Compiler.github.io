# Learn-Compiler Lab 02: mini-pypto (Huawei PyPTO-inspired MLIR Tile DSL)
OPT := build/mini-pypto-opt
ART := artifacts
PY  := python3 -B

# Reuse numpy from Lab 01's venv if system python lacks numpy
NUMPY_PY := $(shell [ -x ../01-mini-model-compiler/.venv/bin/python ] && echo ../01-mini-model-compiler/.venv/bin/python -B || echo python3 -B)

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
	# 未融合基线分析（仅调度标注，不做融合）
	$(OPT) $(ART)/01_pypto_raw.mlir --pypto-core-schedule > $(ART)/01b_unfused_scheduled.mlir
	# PyPTO 优化流水线：融合 -> AIC/AIV 异构调度 + 最小 tsync -> Ping-Pong 双缓冲
	$(OPT) $(ART)/01_pypto_raw.mlir --pypto-fusion > $(ART)/02_fused.mlir
	$(OPT) $(ART)/02_fused.mlir --pypto-core-schedule > $(ART)/03_scheduled.mlir
	$(OPT) $(ART)/03_scheduled.mlir --pypto-double-buffer > $(ART)/04_double_buffered.mlir

compile:
	# 1) 未融合基线 -> LLVM IR -> lib_unfused.so
	$(OPT) $(ART)/01_pypto_raw.mlir --pypto-to-standard > $(ART)/unfused_scf.mlir
	mlir-opt-19 $(ART)/unfused_scf.mlir \
	  --convert-scf-to-cf --expand-strided-metadata --lower-affine \
	  --finalize-memref-to-llvm --convert-arith-to-llvm --convert-func-to-llvm \
	  --convert-cf-to-llvm --reconcile-unrealized-casts > $(ART)/unfused_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/unfused_llvm.mlir -o $(ART)/unfused.ll
	clang++-19 -O2 -shared -fPIC $(ART)/unfused.ll -o $(ART)/lib_unfused.so
	# 2) PyPTO 融合分块版 -> LLVM IR -> lib_pypto_fused.so
	$(OPT) $(ART)/04_double_buffered.mlir --pypto-to-standard > $(ART)/fused_scf.mlir
	mlir-opt-19 $(ART)/fused_scf.mlir \
	  --convert-scf-to-cf --expand-strided-metadata --lower-affine \
	  --finalize-memref-to-llvm --convert-arith-to-llvm --convert-func-to-llvm \
	  --convert-cf-to-llvm --reconcile-unrealized-casts > $(ART)/fused_llvm.mlir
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
