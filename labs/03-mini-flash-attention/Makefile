# Learn-Compiler Lab 03: mini-flash-attention (Online Softmax & Tiled FlashAttention in MLIR 19)
ART := artifacts
PY  := $(shell [ -x ../01-mini-model-compiler/.venv/bin/python ] && echo ../01-mini-model-compiler/.venv/bin/python -B || echo python3 -B)

LOWER_FLAGS := \
  --convert-math-to-libm \
  --convert-scf-to-cf \
  --expand-strided-metadata \
  --lower-affine \
  --finalize-memref-to-llvm \
  --convert-arith-to-llvm \
  --convert-func-to-llvm \
  --convert-cf-to-llvm \
  --reconcile-unrealized-casts

.PHONY: all emit compile bench run clean

all: run

emit:
	python3 -B attention_mlir.py --out-dir $(ART)

compile:
	mlir-opt-19 $(ART)/01_naive_attention.mlir $(LOWER_FLAGS) > $(ART)/naive_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/naive_llvm.mlir -o $(ART)/naive.ll
	clang++-19 -O2 -shared -fPIC $(ART)/naive.ll -lm -o $(ART)/lib_naive_attn.so

	mlir-opt-19 $(ART)/02_flash_attention.mlir $(LOWER_FLAGS) > $(ART)/flash_llvm.mlir
	mlir-translate-19 --mlir-to-llvmir $(ART)/flash_llvm.mlir -o $(ART)/flash.ll
	clang++-19 -O2 -shared -fPIC $(ART)/flash.ll -lm -o $(ART)/lib_flash_attn.so

bench:
	$(PY) bench_and_verify.py \
	  --naive-so $(ART)/lib_naive_attn.so \
	  --flash-so $(ART)/lib_flash_attn.so

run: emit compile bench

clean:
	rm -rf $(ART)
