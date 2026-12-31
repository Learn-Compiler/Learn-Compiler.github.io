// 高层 FlashAttention IR —— 仅 1 条 flash.attention 算子，零手写 scf.for！
// 同一个输入分别交给 --lower-attention-naive 与 --lower-attention-flash 自动降级。
module {
  func.func @attention(
      %Q: memref<256x64xf32>,
      %K: memref<256x64xf32>,
      %V: memref<256x64xf32>,
      %O: memref<256x64xf32>) attributes {llvm.emit_c_interface} {
    flash.attention %Q, %K, %V, %O {br = 32 : i64, bc = 32 : i64, scale = 0.125 : f32}
      : memref<256x64xf32>, memref<256x64xf32>, memref<256x64xf32>, memref<256x64xf32>
    return
  }
}
