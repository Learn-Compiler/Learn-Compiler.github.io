---
title: "源码阅读模板"
description: "用于追踪 LLVM / MLIR 上游源码调用链与数据结构的标准模板。"
---

```mdx
---
title: "源码追踪：<模块/Pass 名称>"
description: "追踪 commit 与核心调用路径"
---

## 源码版本与入口
- **仓库 & Commit**：`llvm/llvm-project @ <hash>`
- **入口文件**：`mlir/lib/...`

## 核心数据结构
用表格列出最关键的 3~5 个类及其所有权关系。

## 关键调用链
画一条从入口函数到核心变换的简化链路。

## 调试命令
记录本次阅读使用的 `mlir-opt --debug-only=...` 或 `gdb` 命令。
```
