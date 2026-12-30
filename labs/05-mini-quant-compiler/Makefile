# Learn-Compiler Lab 05: mini-quant-compiler (PTQ Symmetric INT8 MLP in MLIR 19)
ART := artifacts
PY  := $(shell [ -x ../01-mini-model-compiler/.venv/bin/python ] && echo ../01-mini-model-compiler/.venv/bin/python -B || echo python3 -B)

TO_LLVM := \
  --convert-scf-to-cf \
  --expand-strided-metadata \
  --lower-affine \
  --finalize-memref-to-llvm \
  --convert-arith-to-llvm \
  --convert-func-to-llvm \
  --convert-cf-to-llvm \
  --reconcile-unrealized-casts

.PHONY: all calibrate emit compile verify run clean

all: run

calibrate:
	$(PY) models/export_and_calibrate.py

emit:
	python3 -B compiler/emit_mlir.py

compile:
	mlir-opt-19 $(ART)/01_fp32_mlp.mlir $(TO_LLVM) > $(ART)/fp32_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/fp32_llvm.mlir -o $(ART)/fp32.ll
	clang++-19 -O2 -shared -fPIC $(ART)/fp32.ll -o $(ART)/lib_fp32.so

	mlir-opt-19 $(ART)/02_int8_mlp.mlir $(TO_LLVM) > $(ART)/int8_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/int8_llvm.mlir -o $(ART)/int8.ll
	clang++-19 -O2 -shared -fPIC $(ART)/int8.ll -o $(ART)/lib_int8.so

verify:
	$(PY) runtime/verify_quant.py

run: calibrate emit compile verify

clean:
	rm -rf $(ART)
