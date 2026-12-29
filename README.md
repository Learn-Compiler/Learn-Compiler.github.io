# Learn-Compiler

面向编程小白与编译器学习者的开源教程站点，基于 **[Fumadocs](https://fumadocs.dev) + Next.js Static Export** 构建（简体中文为主语言）。

在线地址：`https://learn-compiler.github.io/`

## 当前课程：MLIR × C++ 零基础分层实战教程（L0 ~ L5）

| 层级 | 内容 | 投入优先级 |
| --- | --- | --- |
| **L0** | 名词扫盲词典（20 词） | 先读一遍 |
| **L1** | 语言基础（8 个可运行示例 + 报错对照表） | 必会 |
| **L2** | 现代惯用法（CRTP / Traits / 模板特化 / 编译期分支） | 读懂即可 |
| **L3** | LLVM 工具库原理与速查表 | 高频查表 |
| **L4** | MLIR 专有模式与设计思路（嵌套 IR / OpBuilder / TableGen / 重写） | 核心重点 |
| **L5** | 渐进式降级（Progressive Lowering / Dialect Conversion / 源码破译） | 核心重点 |

## 本地开发与实验运行

```bash
# 1. 启动 Fumadocs 文档站点预览
npm install --legacy-peer-deps
npm run dev

# 2. 构建静态导出产物（输出到 out/）
npm run build

# 3. 编译并运行全部 16 个 C++17 实验（零外部依赖）
make -C labs/00-mlir-cpp run
```

写作模板已归档至仓库根目录 [`templates/`](templates/)，不影响教程站点侧边栏。
