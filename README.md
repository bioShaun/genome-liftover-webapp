# Genome Liftover

基于 Chain 比对文件的多物种基因组坐标转换工具，支持批量输入，单次最多 1,000 个区间。

- **前端**：Next.js + shadcn/ui + Tailwind CSS，中英文双语
- **后端**：FastAPI + [jeremymcrae/liftover](https://github.com/jeremymcrae/liftover)（C++/Cython 引擎）
- **间接转换**：自动通过中间版本串联转换（如 v3 → v4 → v5）

## 功能特性

- 🔄 多物种支持，新增物种只需放入 chain 文件
- ⚡ C++ 引擎，大基因组 chain 加载 ~1s（对比纯 Python 的 ~20s）
- 🔗 无直连 chain 时自动 BFS 寻路，支持多跳间接转换
- 📁 支持文件上传（≤2MB）和 TSV 下载/复制
- 🌐 中英文双语，语言偏好自动持久化
- 🐳 Docker 一键部署

## 支持的输入格式

每行一个坐标，支持以下分隔形式：

| 格式 | 示例 |
|------|------|
| `chrom:start-end` | `chr1:1000-2000` |
| `chrom:start` | `3B:8528404` |
| `chrom start end` | `chr3 500000 600000` |
| `chrom start` | `3B 8528404` |

染色体名支持 `chr1`、`1`、`3B`、`chr3B` 等格式。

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

前端通过 Next.js rewrites 将 `/api/v1/*` 代理到后端（默认 `http://localhost:8001`），无需处理 CORS。

## 测试

```bash
# 后端
cd backend && source venv/bin/activate && python -m pytest tests/ -v

# 前端
cd frontend && npx vitest run
```

## Docker 部署

```bash
docker compose up --build
```

- 前端：http://localhost:3000
- 后端：http://localhost:8001
- Chain 文件通过 `./chains` 目录挂载

## Chain 文件目录约定

```text
chains/
  <species>/
    {source}_to_{target}.chain.gz
```

示例：

```text
chains/
  maize/
    AGPv3_to_B73_RefGen_v4.chain.gz
    B73_RefGen_v4_to_Zm-B73-REFERENCE-NAM-5.0.chain.gz
  wheat/
    IWGSC1.1_to_IWGSC2.1.chain.gz
```

> 新增物种只需创建子目录并放入 chain 文件，无需修改任何代码。若 A→B 和 B→C 的 chain 文件均存在，系统会自动支持 A→C 的间接转换。

## 项目结构

```text
genome-liftover/
├── frontend/                # Next.js 前端
│   ├── src/
│   │   ├── app/             # 页面（首页 + About）
│   │   ├── components/      # ConfigPanel / InputPanel / ResultsTable
│   │   └── lib/             # i18n / 类型定义 / 坐标解析
│   └── public/
│       └── chains-meta.json # Chain 来源元数据（About 页面展示）
├── backend/                 # FastAPI 后端
│   ├── app/
│   │   ├── main.py          # 入口 + 路由
│   │   ├── chain_manager.py # Chain 发现 / 懒加载 / BFS 路径搜索
│   │   ├── liftover_service.py  # 坐标转换（单跳 + 多跳）
│   │   └── models.py        # Pydantic 模型
│   └── tests/
├── chains/                  # Chain 文件（按物种子目录）
├── docs/                    # 技术文档
└── docker-compose.yml
```
