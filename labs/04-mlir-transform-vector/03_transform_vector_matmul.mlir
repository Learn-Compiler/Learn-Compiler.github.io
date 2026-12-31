module attributes {transform.with_named_sequence} {
  func.func @matmul_vector(%A: memref<256x256xf32>, %B: memref<256x256xf32>, %C: memref<256x256xf32>) attributes {llvm.emit_c_interface} {
    %zero = arith.constant 0.0 : f32
    linalg.fill ins(%zero : f32) outs(%C : memref<256x256xf32>)
    linalg.matmul ins(%A, %B : memref<256x256xf32>, memref<256x256xf32>) outs(%C : memref<256x256xf32>)
    return
  }

  // 全自动 Transform Dialect 向量化：同一份 linalg.matmul，零手写 vector.fma！
  transform.named_sequence @__transform_main(%root: !transform.any_op {transform.readonly}) {
    %fill = transform.structured.match ops{["linalg.fill"]} in %root
      : (!transform.any_op) -> !transform.any_op
    %f_tiled, %fl0, %fl1 = transform.structured.tile_using_for %fill tile_sizes [1, 8]
      : (!transform.any_op) -> (!transform.any_op, !transform.any_op, !transform.any_op)

    %mm = transform.structured.match ops{["linalg.matmul"]} in %root
      : (!transform.any_op) -> !transform.any_op

    // 1) L1 缓存分块: [32, 32, 32]
    %t1, %l0, %l1, %l2 = transform.structured.tile_using_for %mm tile_sizes [32, 32, 32]
      : (!transform.any_op) -> (!transform.any_op, !transform.any_op, !transform.any_op, !transform.any_op)

    // 2) AVX2 微核分块: [4, 8, 1]（对齐 4x vector<8xf32> 寄存器累加器！）
    %t2, %vl0, %vl1, %vl2 = transform.structured.tile_using_for %t1 tile_sizes [4, 8, 1]
      : (!transform.any_op) -> (!transform.any_op, !transform.any_op, !transform.any_op, !transform.any_op)

    // 3) 自动向量化为 vector.transfer_read + vector.contract + vector.transfer_write
    %func = transform.structured.match ops{["func.func"]} in %root
      : (!transform.any_op) -> !transform.any_op
    %func_v = transform.structured.vectorize_children_and_apply_patterns %func {vectorize_padding}
      : (!transform.any_op) -> !transform.any_op

    // 4) 自动降级 vector.contract -> outerproduct -> vector.fma -> 1D transfer!
    transform.apply_patterns to %func_v {
      transform.apply_patterns.vector.lower_contraction lowering_strategy = "outerproduct"
      transform.apply_patterns.vector.lower_outerproduct
      transform.apply_patterns.vector.lower_transfer max_transfer_rank = 1
    } : !transform.any_op

    transform.yield
  }
}
