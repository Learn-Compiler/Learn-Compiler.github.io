// Transform Dialect 外部调度库：对 pypto-to-linalg 产出的 linalg.matmul 自动分块与 i-k-j 重排！
module attributes {transform.with_named_sequence} {
  transform.named_sequence @__transform_main(%root: !transform.any_op {transform.readonly}) {
    %mm = transform.structured.match ops{["linalg.matmul"]} in %root
      : (!transform.any_op) -> !transform.any_op
    %tiled, %l0, %l1, %l2 = transform.structured.tile_using_for %mm tile_sizes [64, 64, 64]
      : (!transform.any_op) -> (!transform.any_op, !transform.any_op, !transform.any_op, !transform.any_op)
    %gen = transform.structured.generalize %tiled
      : (!transform.any_op) -> !transform.any_op
    %inter = transform.structured.interchange %gen iterator_interchange = [0, 2, 1]
      : (!transform.any_op) -> !transform.any_op
    transform.yield
  }
}
