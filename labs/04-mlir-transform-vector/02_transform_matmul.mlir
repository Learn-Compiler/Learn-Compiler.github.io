module attributes {transform.with_named_sequence} {
  func.func @matmul_tiled(%A: memref<256x256xf32>, %B: memref<256x256xf32>, %C: memref<256x256xf32>) attributes {llvm.emit_c_interface} {
    %zero = arith.constant 0.0 : f32
    linalg.fill ins(%zero : f32) outs(%C : memref<256x256xf32>)
    linalg.matmul ins(%A, %B : memref<256x256xf32>, memref<256x256xf32>) outs(%C : memref<256x256xf32>)
    return
  }

  // Transform Dialect 声明式调度：算法与调度彻底分离！
  transform.named_sequence @__transform_main(%root: !transform.any_op {transform.readonly}) {
    %mm = transform.structured.match ops{["linalg.matmul"]} in %root
      : (!transform.any_op) -> !transform.any_op

    // 1) 按 32x32x32 分块，让子矩阵常驻 L1d 缓存
    %tiled, %l0, %l1, %l2 = transform.structured.tile_using_for %mm tile_sizes [32, 32, 32]
      : (!transform.any_op) -> (!transform.any_op, !transform.any_op, !transform.any_op, !transform.any_op)

    // 2) 把块内 linalg.matmul 泛化为 linalg.generic，再重排循环为 i-k-j
    %gen = transform.structured.generalize %tiled
      : (!transform.any_op) -> !transform.any_op
    %inter = transform.structured.interchange %gen iterator_interchange = [0, 2, 1]
      : (!transform.any_op) -> !transform.any_op

    transform.yield
  }
}
