# Learn-Compiler Lab 05: Real MLIR Quant Dialect PTQ Compiler (auto QDQ + auto lowering)
OPT := build/mini-quant-opt
ART := artifacts
PY  := $(shell [ -x ../01-mini-model-compiler/.venv/bin/python ] && echo ../01-mini-model-compiler/.venv/bin/python -B || echo python3 -B)

AUTO_LOWER := \
  --empty-tensor-to-alloc-tensor \
  --one-shot-bufferize="bufferize-function-boundaries allow-unknown-ops function-boundary-type-conversion=identity-layout-map" \
  --convert-bufferization-to-memref \
  --convert-linalg-to-loops \
  --convert-scf-to-cf \
  --expand-strided-metadata \
  --lower-affine \
  --finalize-memref-to-llvm \
  --convert-arith-to-llvm \
  --convert-func-to-llvm \
  --convert-cf-to-llvm \
  --reconcile-unrealized-casts

.PHONY: all build-opt calibrate quantize compile verify run clean

all: run

build-opt:
	cmake -S . -B build -G Ninja \
	  -DMLIR_DIR=/usr/lib/llvm-19/lib/cmake/mlir \
	  -DCMAKE_BUILD_TYPE=Release
	cmake --build build -j$$(nproc)

calibrate:
	$(PY) models/export_and_calibrate.py

quantize:
	# 1) C++ Pass 自动在纯 FP32 Linalg IR 上插入官方 quant.qcast / quant.dcast QDQ 节点！
	$(OPT) 01_fp32_linalg.mlir \
	  --pass-pipeline="builtin.module(func.func(insert-quant-qdq{s-x=$$($(PY) -c 'import json;print(json.load(open("$(ART)/scales.json"))["s_x"])') s-w1=$$($(PY) -c 'import json;print(json.load(open("$(ART)/scales.json"))["s_w1"])') s-act1=$$($(PY) -c 'import json;print(json.load(open("$(ART)/scales.json"))["s_act1"])') s-w2=$$($(PY) -c 'import json;print(json.load(open("$(ART)/scales.json"))["s_w2"])')}))" \
	  > $(ART)/02_qdq_quant.mlir
	# 2) C++ Pass 自动匹配 QDQ 并降级为 i8 x i8 -> i32 linalg.generic GEMM + rescale！
	$(OPT) $(ART)/02_qdq_quant.mlir --lower-quant-to-int8-linalg > $(ART)/03_int8_linalg.mlir

compile:
	# 同一份 01_fp32_linalg.mlir 自动降级 -> lib_fp32.so
	mlir-opt-19 01_fp32_linalg.mlir $(AUTO_LOWER) > $(ART)/fp32_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/fp32_llvm.mlir -o $(ART)/fp32.ll
	clang++-19 -O2 -shared -fPIC $(ART)/fp32.ll -o $(ART)/lib_fp32.so
	# 自动 QDQ 降级后的 03_int8_linalg.mlir 自动降级 -> lib_int8.so
	mlir-opt-19 $(ART)/03_int8_linalg.mlir $(AUTO_LOWER) > $(ART)/int8_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/int8_llvm.mlir -o $(ART)/int8.ll
	clang++-19 -O2 -shared -fPIC $(ART)/int8.ll -o $(ART)/lib_int8.so

verify:
	$(PY) runtime/verify_quant.py

run: build-opt calibrate quantize compile verify

clean:
	rm -rf build $(ART)
