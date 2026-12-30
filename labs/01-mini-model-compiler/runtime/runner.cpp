#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <iomanip>

/// 与 MLIR llvm.emit_c_interface 生成的 2D float MemRef 描述符完全一致
struct MemRef2DF32 {
  float *allocated;
  float *aligned;
  int64_t offset;
  int64_t sizes[2];
  int64_t strides[2];
};

extern "C" void _mlir_ciface_forward(MemRef2DF32 *out, MemRef2DF32 *in);

int main() {
  float input[4] = {0.5f, -1.2f, 0.8f, 1.5f};
  MemRef2DF32 in_desc{input, input, 0, {1, 4}, {4, 1}};
  MemRef2DF32 out_desc{};

  _mlir_ciface_forward(&out_desc, &in_desc);

  std::cout << "[C++ runner] output shape = (" << out_desc.sizes[0] << ", "
            << out_desc.sizes[1] << "), values = [";
  std::cout << std::fixed << std::setprecision(6);
  for (int64_t c = 0; c < out_desc.sizes[1]; ++c) {
    if (c > 0)
      std::cout << ", ";
    std::cout << out_desc.aligned[out_desc.offset + c * out_desc.strides[1]];
  }
  std::cout << "]\n";

  if (out_desc.allocated)
    std::free(out_desc.allocated);
  return 0;
}
