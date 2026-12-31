cmake_minimum_required(VERSION 3.20)
project(mini_flash_opt LANGUAGES C CXX)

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
include_directories(${CMAKE_CURRENT_SOURCE_DIR}/include)
include_directories(${CMAKE_CURRENT_BINARY_DIR}/include)
link_directories(${LLVM_BUILD_LIBRARY_DIR})
add_definitions(${LLVM_DEFINITIONS})

file(MAKE_DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/include/Flash)

set(LLVM_TARGET_DEFINITIONS include/Flash/FlashOps.td)
mlir_tablegen(include/Flash/FlashDialect.h.inc -gen-dialect-decls -dialect=flash)
mlir_tablegen(include/Flash/FlashDialect.cpp.inc -gen-dialect-defs -dialect=flash)
mlir_tablegen(include/Flash/FlashOps.h.inc -gen-op-decls)
mlir_tablegen(include/Flash/FlashOps.cpp.inc -gen-op-defs)
add_public_tablegen_target(FlashIncGen)

add_executable(mini-flash-opt
  lib/FlashDialect.cpp
  lib/LowerAttentionPass.cpp
  tools/mini-flash-opt.cpp
)
add_dependencies(mini-flash-opt FlashIncGen)

llvm_update_compile_flags(mini-flash-opt)

target_link_libraries(mini-flash-opt PRIVATE
  MLIRIR
  MLIRPass
  MLIRSupport
  MLIROptLib
  MLIRFuncDialect
  MLIRArithDialect
  MLIRMemRefDialect
  MLIRSCFDialect
  MLIRMathDialect
  MLIRTransforms
)

mlir_check_all_link_libraries(mini-flash-opt)
