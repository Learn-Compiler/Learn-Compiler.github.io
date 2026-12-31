cmake_minimum_required(VERSION 3.20)
project(mini_quant_opt LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(MLIR REQUIRED CONFIG)
list(APPEND CMAKE_MODULE_PATH "${MLIR_CMAKE_DIR}")
list(APPEND CMAKE_MODULE_PATH "${LLVM_CMAKE_DIR}")
include(TableGen)
include(AddLLVM)
include(AddMLIR)
include(HandleLLVMOptions)

include_directories(${LLVM_INCLUDE_DIRS} ${MLIR_INCLUDE_DIRS})
link_directories(${LLVM_BUILD_LIBRARY_DIR})
add_definitions(${LLVM_DEFINITIONS})

add_executable(mini-quant-opt
  compiler/mini_quant_opt.cpp
  compiler/InsertQuantQDQPass.cpp
  compiler/LowerQuantToInt8LinalgPass.cpp
)

llvm_update_compile_flags(mini-quant-opt)

target_link_libraries(mini-quant-opt PRIVATE
  MLIRIR
  MLIRPass
  MLIRSupport
  MLIROptLib
  MLIRFuncDialect
  MLIRArithDialect
  MLIRTensorDialect
  MLIRLinalgDialect
  MLIRQuantDialect
  MLIRQuantUtils
  MLIRTransforms
)

mlir_check_all_link_libraries(mini-quant-opt)
