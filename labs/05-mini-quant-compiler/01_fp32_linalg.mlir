// 纯高层 FP32 Linalg 模型 IR —— 零 i8、零 scf.for！
// 由 mini-quant-opt --insert-quant-qdq 自动插入官方 MLIR quant 方言 QDQ 节点，
// 再由 --lower-quant-to-int8-linalg + 官方 mlir-opt-19 全自动降级为原生 INT8 .so！
#map_bias = affine_map<(d0, d1) -> (d1)>
#map_id   = affine_map<(d0, d1) -> (d0, d1)>

module {
  func.func @mlp(
      %X:  tensor<16x128xf32>,
      %W1: tensor<128x256xf32>,
      %b1: tensor<256xf32>,
      %W2: tensor<256x64xf32>,
      %b2: tensor<64xf32>) -> tensor<16x64xf32> attributes {llvm.emit_c_interface} {
    %zero = arith.constant 0.0 : f32

    // Layer 1: ReLU(X @ W1 + b1)
    %e1 = tensor.empty() : tensor<16x256xf32>
    %z1 = linalg.fill ins(%zero : f32) outs(%e1 : tensor<16x256xf32>) -> tensor<16x256xf32>
    %mm1 = linalg.matmul ins(%X, %W1 : tensor<16x128xf32>, tensor<128x256xf32>) outs(%z1 : tensor<16x256xf32>) -> tensor<16x256xf32>
    %eb1 = tensor.empty() : tensor<16x256xf32>
    %act1 = linalg.generic {indexing_maps = [#map_id, #map_bias, #map_id], iterator_types = ["parallel", "parallel"]}
        ins(%mm1, %b1 : tensor<16x256xf32>, tensor<256xf32>) outs(%eb1 : tensor<16x256xf32>) {
      ^bb0(%in: f32, %bias: f32, %out: f32):
        %s = arith.addf %in, %bias : f32
        %r = arith.maximumf %s, %zero : f32
        linalg.yield %r : f32
    } -> tensor<16x256xf32>

    // Layer 2: act1 @ W2 + b2
    %e2 = tensor.empty() : tensor<16x64xf32>
    %z2 = linalg.fill ins(%zero : f32) outs(%e2 : tensor<16x64xf32>) -> tensor<16x64xf32>
    %mm2 = linalg.matmul ins(%act1, %W2 : tensor<16x256xf32>, tensor<256x64xf32>) outs(%z2 : tensor<16x64xf32>) -> tensor<16x64xf32>
    %eb2 = tensor.empty() : tensor<16x64xf32>
    %out = linalg.generic {indexing_maps = [#map_id, #map_bias, #map_id], iterator_types = ["parallel", "parallel"]}
        ins(%mm2, %b2 : tensor<16x64xf32>, tensor<64xf32>) outs(%eb2 : tensor<16x64xf32>) {
      ^bb0(%in: f32, %bias: f32, %out_v: f32):
        %s = arith.addf %in, %bias : f32
        linalg.yield %s : f32
    } -> tensor<16x64xf32>

    return %out : tensor<16x64xf32>
  }
}
