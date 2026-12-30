# Learn-Compiler 实验代码总入口
.PHONY: all run clean modelc pypto flash vec quant

all:
	$(MAKE) -C 00-mlir-cpp all

run:
	$(MAKE) -C 00-mlir-cpp run

clean:
	$(MAKE) -C 00-mlir-cpp clean

modelc:
	$(MAKE) -C 01-mini-model-compiler run

pypto:
	$(MAKE) -C 02-mini-pypto run

flash:
	$(MAKE) -C 03-mini-flash-attention run

vec:
	$(MAKE) -C 04-mlir-transform-vector run

quant:
	$(MAKE) -C 05-mini-quant-compiler run
