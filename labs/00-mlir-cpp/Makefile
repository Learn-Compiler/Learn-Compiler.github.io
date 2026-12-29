# 一键编译并运行 MLIR × C++ 基础教程全部 16 个零依赖 C++17 示例
# 用法：
#   make all     # 编译到 build/
#   make run     # 编译并依次运行全部 16 个示例
#   make L1      # 只运行 L1（支持 L1 / L2 / L3 / L4 / L5）
#   make clean   # 清理编译产物

CXX      := g++
CXXFLAGS := -std=c++17 -O2 -Wall -Wextra
BUILD    := build

SRCS := $(sort $(wildcard L*.cpp))
BINS := $(patsubst %.cpp,$(BUILD)/%,$(SRCS))

.PHONY: all run clean L1 L2 L3 L4 L5

all: $(BINS)

$(BUILD)/%: %.cpp | $(BUILD)
	$(CXX) $(CXXFLAGS) $< -o $@

$(BUILD):
	mkdir -p $(BUILD)

run: all
	@for bin in $(BINS); do \
		echo "==================== $$bin ===================="; \
		./$$bin; \
		echo ""; \
	done

L1 L2 L3 L4 L5: all
	@for bin in $(BUILD)/$@_*; do \
		echo "==================== $$bin ===================="; \
		./$$bin; \
		echo ""; \
	done

clean:
	rm -rf $(BUILD)
