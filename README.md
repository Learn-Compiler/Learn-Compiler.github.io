# Learn-Compiler

开源编译器学习组织博客与系列教程站点，基于 **[Fumadocs](https://fumadocs.dev) + Next.js Static Export** 构建（简体中文为主语言）。

在线地址：`https://learn-compiler.github.io/`

## 站点结构

- **组织首页**（`/`）：定位、特点、已发布系列教程与最新博客
- **教程文档**（`/docs`）：基于 Fumadocs `root: true` 的多系列独立侧边栏架构
  - 首个基础必修系列：[`content/docs/foundations/mlir-cpp/`](content/docs/foundations/mlir-cpp/)（L0 ~ L5 + 代码实验室）
- **组织博客**（`/blog`）：[`content/blog/`](content/blog/) — 学习方法论、发布日志与源码阅读笔记
- **关于组织**（`/about`）：仓库分工、新增系列 / 文章指南
- **实验代码**（`labs/`）：与教程配套的零依赖可编译源码，由 GitHub Actions 自动验证
- **写作模板**（`templates/`）：6 段式教程、论文精读、源码追踪模板

## 本地开发

```bash
npm install --legacy-peer-deps
npm run dev                  # 本地实时预览
npm run build                # 构建静态导出（out/）
make -C labs/00-mlir-cpp run # 编译并运行全部 16 个 C++17 实验
```
