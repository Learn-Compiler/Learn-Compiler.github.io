# Learn-Compiler

面向初学者与工程实践者的开源编译器学习组织站点，基于 **[Fumadocs](https://fumadocs.dev) + Next.js Static Export** 构建。

在线地址：`https://learn-compiler.github.io/`

## 学习主线（按顺序推进）

| 板块 | 路径 | 状态 |
| --- | --- | --- |
| **00 · 基础地基（必修）** | [`content/docs/foundations/mlir-cpp/`](content/docs/foundations/mlir-cpp/)（L0 ~ L5 + 代码实验室） | ✅ 已上线（16 个 C++17 示例） |
| **01 · 编译器前端** | [`content/docs/frontend/`](content/docs/frontend/) | 规划中 |
| **02 · MLIR 进阶** | [`content/docs/mlir/`](content/docs/mlir/) | 规划中 |
| **03 · LLVM IR & CodeGen** | [`content/docs/llvm/`](content/docs/llvm/) | 规划中 |
| **04 · 体系结构与性能调优** | [`content/docs/backend-arch/`](content/docs/backend-arch/) | 规划中 |
| **05 · 端到端实战项目** | [`content/docs/projects/`](content/docs/projects/) | 规划中 |
| **统一写作模板** | [`content/docs/templates/`](content/docs/templates/) | ✅ 可用 |

## 本地开发与实验运行

```bash
# 1. 启动 Fumadocs 文档站点预览
npm install
npm run dev

# 2. 构建静态导出产物（输出到 out/）
npm run build

# 3. 编译并运行基础课程全部 16 个 C++17 实验（零外部依赖）
make -C labs/00-mlir-cpp run
```

## 版权与致谢

- 本仓库采用 BSD-3-Clause 协议。
- 基础必修课程 **MLIR × C++（L0 ~ L5）** 参考整理自知乎作者 **Arthur** 的文章《[读 MLIR 前的 C++ 功力地图](https://zhuanlan.zhihu.com/p/2089533579743314113)》（著作权归原作者所有，仅作非商业学习整理与教学扩充）。
