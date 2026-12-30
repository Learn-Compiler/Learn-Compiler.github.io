# Learn-Compiler Lab 01: Mini MLIR Model Compiler (ONNX & PyTorch -> LLVM -> Native)
VENV     := .venv
PY       := $(VENV)/bin/python -B
ART      := artifacts
MINI_OPT := compiler/mini_opt/build/mini_modelc_opt

.PHONY: all setup export build-opt compile-onnx compile-pytorch verify cpp-runner run clean

all: run

setup:
	python3 -m venv $(VENV)
	$(VENV)/bin/pip install --upgrade pip -q
	$(VENV)/bin/pip install --no-cache-dir -q numpy onnx onnxruntime
	$(VENV)/bin/pip install --no-cache-dir -q torch --index-url https://download.pytorch.org/whl/cpu

export:
	$(PY) models/export_models.py

build-opt:
	cmake -S compiler/mini_opt -B compiler/mini_opt/build -G Ninja \
	  -DMLIR_DIR=/usr/lib/llvm-19/lib/cmake/mlir \
	  -DCMAKE_BUILD_TYPE=Release
	cmake --build compiler/mini_opt/build -j$$(nproc)

compile-onnx:
	$(PY) frontend/onnx_to_tosa.py --onnx $(ART)/mini_mlp.onnx --out $(ART)/onnx/00_from_onnx.mlir
	$(PY) compiler/compile_pipeline.py \
	  --input-mlir $(ART)/onnx/00_from_onnx.mlir \
	  --out-dir $(ART)/onnx \
	  --name onnx \
	  --mini-opt $(MINI_OPT)

compile-pytorch:
	$(PY) frontend/pytorch_to_tosa.py \
	  --state $(ART)/mini_mlp_state.pt \
	  --input $(ART)/input.npy \
	  --out $(ART)/pytorch/00_from_pytorch.mlir
	$(PY) compiler/compile_pipeline.py \
	  --input-mlir $(ART)/pytorch/00_from_pytorch.mlir \
	  --out-dir $(ART)/pytorch \
	  --name pytorch \
	  --mini-opt $(MINI_OPT)

verify:
	$(PY) runtime/run_and_verify.py \
	  --so $(ART)/onnx/libmodel_onnx.so \
	  --label ONNX \
	  --input $(ART)/input.npy \
	  --golden-pt $(ART)/golden_pytorch.npy \
	  --golden-ort $(ART)/golden_ort.npy
	$(PY) runtime/run_and_verify.py \
	  --so $(ART)/pytorch/libmodel_pytorch.so \
	  --label PyTorch \
	  --input $(ART)/input.npy \
	  --golden-pt $(ART)/golden_pytorch.npy \
	  --golden-ort $(ART)/golden_ort.npy

cpp-runner:
	clang++-19 -std=c++17 -O2 runtime/runner.cpp $(ART)/onnx/libmodel_onnx.so \
	  -Wl,-rpath,'$$ORIGIN' -o $(ART)/onnx/run_model
	$(ART)/onnx/run_model

run: export build-opt compile-onnx compile-pytorch verify cpp-runner

clean:
	rm -rf $(ART) compiler/mini_opt/build
