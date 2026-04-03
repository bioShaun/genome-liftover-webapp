# 前后端优化实施计划

## Phase 1：基础设施修复（无功能变更）

### 1.1 消除 CORS — Next.js API 代理
- 在 `next.config.mjs` 中配置 `rewrites`，将 `/api/v1/*` 代理到后端
- 前端 `API_BASE_URL` 改为 `""` (相对路径)，通过同源访问后端
- 后端 CORS 中间件改为仅允许环境变量指定的 origin
- 新增 `.env.local` 和 `NEXT_PUBLIC_API_URL` 环境变量

### 1.2 修复后端 health 端点 bug
- `main.py:157` 的 `get_liftover.__func__` 判断无意义，改为直接检查 `key in chain_manager._cache`

## Phase 2：i18n 完善

### 2.1 拆分字典文件
- 创建 `src/lib/locales/en.ts` 和 `src/lib/locales/zh.ts`
- `i18n.tsx` 改为从这两个文件导入

### 2.2 语言持久化
- `I18nProvider` 初始化时读取 `localStorage.getItem("locale")`
- `toggleLocale` 时写入 `localStorage`

### 2.3 html lang + document.title 同步
- `I18nProvider` 中添加 `useEffect`，切换时更新 `document.documentElement.lang` 和 `document.title`

### 2.4 API 错误保留英文
- 专业生信工具场景，后端错误信息保持英文原样展示（不做映射翻译）

### 2.5 中文字体
- 使用系统中文字体栈（PingFang SC / Microsoft YaHei / Hiragino Sans GB）避免外部网络依赖
- 在 `globals.css` 中配置 `font-family` 回退链

## Phase 3：功能增强

### 3.1 文件上传 + 下载
- 前端：在 Data Input 区域新增"上传 BED/TXT 文件"按钮，限制文件大小 ≤ 2MB，读取后填入 Textarea
- 前端：结果区新增"下载 TSV"按钮，生成 `.tsv` 文件下载
- 后端无需改动（已有 max 1000 条限制）

### 3.2 加载/错误边界
- assemblies 加载中显示 Skeleton 占位
- API 不可用时在配置面板显示内联错误提示（替代仅 toast）

## Phase 4：代码质量

### 4.1 组件拆分
将 `liftover-workspace.tsx` 拆分为：
- `ConfigPanel.tsx` — 物种/版本选择
- `InputPanel.tsx` — 文本输入 + 文件上传 + 执行按钮
- `ResultsTable.tsx` — 结果表格 + 复制/下载
- `liftover-workspace.tsx` — 组合以上组件 + 状态管理

### 4.2 添加测试
- 后端：`pytest` 测试坐标转换逻辑、chain 文件名解析正则
- 前端：对 `parseInputText` 正则解析函数写单测

## Phase 5：部署配置

### 5.1 Docker 化
- `backend/Dockerfile` — Python FastAPI
- `frontend/Dockerfile` — Next.js standalone 输出
- 根目录 `docker-compose.yml` — 编排前后端 + 挂载 chains 目录
