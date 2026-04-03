# 植物基因组 Liftover Web 服务架构规划

本文档汇集了构建在线植物基因组坐标转换（Liftover）平台的技术栈、目录结构及开发规划。
该平台不绑定特定物种，支持通过 Chain 文件动态扩展任意基因组版本间的坐标转换。

## 1. 技术栈选型

*   **前端 (Frontend)**:
    *   **核心框架**: Next.js (React) + App Router
    *   **UI 库**: shadcn/ui + Tailwind CSS
    *   **职责**: 用户输入的自由文本解析（如 `3B-8848580`）、结构化后发送给后端、结果展示与导出

*   **后端 (Backend)**:
    *   **核心框架**: FastAPI (Python)
    *   **Liftover 引擎**: `pyliftover`（纯 Python，按需懒加载 chain，首次请求加载后缓存）
    *   **Chain 管理**: 自动扫描 `chains/<species>/` 子目录，动态识别物种 + source→target 组合
    *   **安全**: slowapi 限流（60次/分钟/IP）+ 单次请求坐标数上限（1000 条）

## 2. Chain 文件目录约定

Chain 文件按**物种子目录**组织，文件名遵循 `{source}_to_{target}.chain.gz` 命名约定：

```
chains/
├── maize/                                              # 物种：玉米
│   ├── AGPv3_to_B73_RefGen_v4.chain.gz
│   ├── B73_RefGen_v4_to_AGPv3.chain.gz
│   ├── B73_RefGen_v4_to_Zm-B73-REFERENCE-NAM-5.0.chain.gz
│   └── Zm-B73-REFERENCE-NAM-5.0_to_B73_RefGen_v4.chain.gz
├── wheat/                                              # 物种：小麦
│   ├── IWGSC_v1.1_to_v2.1.chain.gz
│   └── IWGSC_v2.1_to_v1.1.chain.gz
└── rice/                                               # 物种：水稻（以后扩展）
    └── ...
```

> **新增物种只需创建子目录并放入 chain 文件，无需修改任何代码。**

## 3. 核心 API 设计

### 3.1 获取可用转换组合（含物种信息）
```http
GET /api/v1/assemblies
```
```json
{
    "assemblies": [
        {
            "species": "maize",
            "source": "B73_RefGen_v4",
            "target": "AGPv3"
        },
        {
            "species": "maize",
            "source": "AGPv3",
            "target": "B73_RefGen_v4"
        },
        {
            "species": "wheat",
            "source": "IWGSC_v1.1",
            "target": "IWGSC_v2.1"
        }
    ]
}
```
前端利用 `species` 字段做筛选/分组，用户先选物种，再选版本组合。

### 3.2 坐标转换
```http
POST /api/v1/liftover
Content-Type: application/json

{
    "species": "maize",
    "source": "B73_RefGen_v4",
    "target": "Zm-B73-REFERENCE-NAM-5.0",
    "coordinates": [
        { "chrom": "chr3", "start": 8848580, "end": 8848580 },
        { "chrom": "chr1", "start": 2000000, "end": 2000500 }
    ]
}
```

*Response (200 OK):*
```json
{
    "status": "success",
    "results": [
        {
            "input": { "chrom": "chr3", "start": 8848580, "end": 8848580 },
            "output": { "chrom": "chr3", "start": 9200100, "end": 9200100 },
            "success": true
        },
        {
            "input": { "chrom": "chr1", "start": 2000000, "end": 2000500 },
            "output": null,
            "success": false,
            "error": "Unmapped in target assembly"
        }
    ]
}
```

## 4. 目录结构

```text
genome-liftover/
├── frontend/                   # Next.js 项目
│   ├── app/                    # App Router (page.tsx, layout.tsx)
│   ├── components/             # 业务组件
│   │   ├── ui/                 # shadcn/ui 底层组件
│   │   ├── liftover-form.tsx   # 主控表单（物种选择→版本选择→坐标输入）
│   │   └── results-table.tsx   # 结果数据表
│   └── lib/                    # 工具函数（坐标解析等）
├── backend/                    # FastAPI 项目
│   ├── app/
│   │   ├── main.py             # 入口 + lifespan 扫描目录
│   │   ├── chain_manager.py    # 懒加载 Chain 管理器（含物种支持）
│   │   ├── liftover_service.py # 坐标转换核心逻辑
│   │   └── models.py           # Pydantic 数据模型
│   ├── requirements.txt
│   └── Dockerfile
├── chains/                     # Chain 文件（按物种子目录）
│   ├── maize/
│   └── wheat/
├── docs/
└── docker-compose.yml
```

## 5. 架构亮点

| 特性 | 设计 |
|------|------|
| **零代码扩展新物种** | 创建 `chains/<species>/` 子目录即可 |
| **秒级启动** | 只扫描目录+文件名，不加载 chain 内容 |
| **懒加载+长期缓存** | 首次请求时加载 chain，之后常驻内存 |
| **线程安全** | double-check locking 防止并发重复加载 |
| **动态前端** | 物种/版本下拉菜单完全由 API 驱动，零硬编码 |

## 6. 开发阶段

1. **Phase 1** ✅ 后端 FastAPI — Chain 管理器 + Liftover 核心 + API 路由
2. **Phase 2** 前端 Next.js — shadcn/ui + 物种/版本选择 + 坐标输入 + 结果表格
3. **Phase 3** 前后端联调 + Docker 部署配置
