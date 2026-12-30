// Explicit MLIR vector dialect matmul kernel targeting 256-bit AVX2+FMA (vector<8xf32>)
module {
  func.func @matmul_vector(%A: memref<256x256xf32>, %B: memref<256x256xf32>, %C: memref<256x256xf32>) attributes {llvm.emit_c_interface} {
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %c8 = arith.constant 8 : index
    %c32 = arith.constant 32 : index
    %c256 = arith.constant 256 : index
    %zero_vec = arith.constant dense<0.0> : vector<8xf32>

    // 先清零输出矩阵（按 8 个 float 向量化清零）
    scf.for %i = %c0 to %c256 step %c1 {
      scf.for %j = %c0 to %c256 step %c8 {
        vector.store %zero_vec, %C[%i, %j] : memref<256x256xf32>, vector<8xf32>
      }
    }

    // 32x32x32 分块 + i-k-j 顺序 + 显式 vector<8xf32> FMA (映射到 AVX2 vfmadd231ps!)
    scf.for %i0 = %c0 to %c256 step %c32 {
      scf.for %k0 = %c0 to %c256 step %c32 {
        scf.for %j0 = %c0 to %c256 step %c32 {
          %i_end = arith.addi %i0, %c32 : index
          %k_end = arith.addi %k0, %c32 : index
          %j_end = arith.addi %j0, %c32 : index
          scf.for %i = %i0 to %i_end step %c1 {
            scf.for %k = %k0 to %k_end step %c1 {
              %a_scalar = memref.load %A[%i, %k] : memref<256x256xf32>
              %a_vec = vector.broadcast %a_scalar : f32 to vector<8xf32>
              scf.for %j = %j0 to %j_end step %c8 {
                %b_vec = vector.load %B[%k, %j] : memref<256x256xf32>, vector<8xf32>
                %c_vec = vector.load %C[%i, %j] : memref<256x256xf32>, vector<8xf32>
                %acc = vector.fma %a_vec, %b_vec, %c_vec : vector<8xf32>
                vector.store %acc, %C[%i, %j] : memref<256x256xf32>, vector<8xf32>
              }
            }
          }
        }
      }
    }
    return
  }
}
