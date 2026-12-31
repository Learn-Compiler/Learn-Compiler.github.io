cmake_minimum_required(VERSION 3.20)
project(mini_pypto LANGUAGES C CXX)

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
include_directories(${CMAKE_CURRENT_SOURCE_DIR}/include)
include_directories(${CMAKE_CURRENT_BINARY_DIR}/include)
link_directories(${LLVM_BUILD_LIBRARY_DIR})
add_definitions(${LLVM_DEFINITIONS})

# TableGen code generation (real mlir-tblgen-19)
file(MAKE_DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/include/PyPTO)

set(LLVM_TARGET_DEFINITIONS include/PyPTO/PyPTODialect.td)
mlir_tablegen(include/PyPTO/PyPTODialect.h.inc -gen-dialect-decls -dialect=pypto)
mlir_tablegen(include/PyPTO/PyPTODialect.cpp.inc -gen-dialect-defs -dialect=pypto)
add_public_tablegen_target(PyPTODialectIncGen)

set(LLVM_TARGET_DEFINITIONS include/PyPTO/PyPTOTypes.td)
mlir_tablegen(include/PyPTO/PyPTOTypes.h.inc -gen-typedef-decls -typedefs-dialect=pypto)
mlir_tablegen(include/PyPTO/PyPTOTypes.cpp.inc -gen-typedef-defs -typedefs-dialect=pypto)
add_public_tablegen_target(PyPTOTypesIncGen)

set(LLVM_TARGET_DEFINITIONS include/PyPTO/PyPTOOps.td)
mlir_tablegen(include/PyPTO/PyPTOOps.h.inc -gen-op-decls)
mlir_tablegen(include/PyPTO/PyPTOOps.cpp.inc -gen-op-defs)
add_public_tablegen_target(PyPTOOpsIncGen)

add_executable(mini-pypto-opt
  lib/PyPTO/PyPTODialect.cpp
  lib/PyPTO/TileFusionPass.cpp
  lib/PyPTO/CoreSchedulePass.cpp
  lib/PyPTO/DoubleBufferPass.cpp
  lib/PyPTO/ConvertPyPTOToLinalgPass.cpp
  tools/mini-pypto-opt.cpp
)

add_dependencies(mini-pypto-opt
  PyPTODialectIncGen
  PyPTOTypesIncGen
  PyPTOOpsIncGen
)

llvm_update_compile_flags(mini-pypto-opt)

target_link_libraries(mini-pypto-opt PRIVATE
  MLIRIR
  MLIRParser
  MLIRPass
  MLIRSupport
  MLIROptLib
  MLIRFuncDialect
  MLIRArithDialect
  MLIRMemRefDialect
  MLIRSCFDialect
  MLIRLinalgDialect
  MLIRTransforms
)

mlir_check_all_link_libraries(mini-pypto-opt)
