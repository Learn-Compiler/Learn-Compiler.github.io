cmake_minimum_required(VERSION 3.20)
project(mini_modelc_opt LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(MLIR REQUIRED CONFIG)
message(STATUS "Using MLIRConfig.cmake in: ${MLIR_DIR}")
message(STATUS "LLVM version: ${LLVM_PACKAGE_VERSION}")

list(APPEND CMAKE_MODULE_PATH "${MLIR_CMAKE_DIR}")
list(APPEND CMAKE_MODULE_PATH "${LLVM_CMAKE_DIR}")
include(TableGen)
include(AddLLVM)
include(AddMLIR)
include(HandleLLVMOptions)

include_directories(${LLVM_INCLUDE_DIRS} ${MLIR_INCLUDE_DIRS})
link_directories(${LLVM_BUILD_LIBRARY_DIR})
add_definitions(${LLVM_DEFINITIONS})

add_executable(mini_modelc_opt
  mini_modelc_opt.cpp
  MiniModelPass.cpp
)

llvm_update_compile_flags(mini_modelc_opt)

target_link_libraries(mini_modelc_opt PRIVATE
  MLIRIR
  MLIRPass
  MLIRSupport
  MLIROptLib
  MLIRFuncDialect
  MLIRTosaDialect
  MLIRArithDialect
  MLIRTensorDialect
  MLIRLinalgDialect
  MLIRTransforms
)

mlir_check_all_link_libraries(mini_modelc_opt)
