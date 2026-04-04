# Genome Liftover

植物基因组坐标转换服务，前端基于 Next.js，后端基于 FastAPI，使用 `pyliftover` 和本地 chain 文件完成不同参考基因组版本之间的坐标映射。

## 支持的输入格式

每行只支持一个坐标，分隔形式固定为以下 4 种之一：

- `chrom:start-end`
- `chrom:start`
- `chrom start`
- `chrom start end`

其中 `chrom` 可以是 `chr1`、`1`、`3B`、`chr3B` 等染色体名。

上传文件时也按同样的文本格式逐行读取，不额外解析 BED/CSV 专用 schema。

## 本地开发

### 后端

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

### 前端

```bash
cd frontend
npm ci
npm run dev
```

默认前端会把 `/api/v1/*` 代理到 `http://localhost:8001`。

## 测试

### 后端

```bash
cd backend
source venv/bin/activate
pip install -r requirements-dev.txt
python -m pytest
```

### 前端

```bash
cd frontend
npm ci
npx vitest run
npm run build
```

## Docker

```bash
docker compose up --build
```

后端默认从挂载的 `./chains` 目录读取 chain 文件。

## Chain 目录约定

```text
chains/
  <species>/
    {source}_to_{target}.chain.gz
```

例如：

```text
chains/maize/B73_RefGen_v4_to_AGPv3.chain.gz
chains/wheat/IWGSC1.1_to_IWGSC2.1.chain.gz
```
