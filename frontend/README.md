# Frontend

Next.js 前端，负责：

- 加载 `/api/v1/assemblies`
- 解析用户输入坐标
- 调用 `/api/v1/liftover`
- 展示与导出结果

## 支持的输入格式

每行只支持以下 4 种分隔形式之一：

- `chrom:start-end`
- `chrom:start`
- `chrom start`
- `chrom start end`

其中 `chrom` 可以是 `chr1`、`1`、`3B`、`chr3B` 等染色体名。

## 本地运行

```bash
npm ci
npm run dev
```

## 检查

```bash
npx vitest run
npm run build
```

更完整的项目说明见仓库根目录的 [README.md](../README.md)。
