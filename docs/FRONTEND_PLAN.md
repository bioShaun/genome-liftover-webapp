# Frontend Architecture & Design Plan (Genome Liftover)

## 1. Aesthetic Direction: "Refined Light Scientific" (浅色科研风)

为了彰显基因组学数据处理的严谨与权威感，我们将采用一种极其干净、无干扰、高度可读的 **浅色科研流派** 设计。这种风格广泛见于顶尖的研究机构平台（如 Broad Institute、Sanger Institute 或优质的现代论文工具网站）。摒弃了泛滥且廉价的深色背景加发光颜色，我们追求的是一种“清爽的电子纸张”质感。

### 视觉特征 (Visual Identity)
*   **Color & Theme (颜色与主题)**:
    *   **极致留白背景**: 采用纯白 (`#FFFFFF`) 到最浅灰 (`#F8FAFC` 或 `#F4F4F5`) 的微妙过渡来区分区块。
    *   **弱化边框 (Subtle Borders)**: 去掉重度阴影，使用精确的 1px 亮灰色边界线 (`#E2E8F0`) 来呈现类似顶级金融/实验报表的整洁度。
    *   **植物/科研点缀色**: 为了契合我们要做的作物（小麦/玉米等）特性，避免喧宾夺主的高饱和色彩，而是采用有气质的 **“植物沉思绿” (Sage / Botanical slate, `#3f6a5b`)** 或 **“权威青蓝” (Cobalt / Teal, `#1d4ed8`)** 作为选中和按钮交互基准色。这能给用户一种可信任的专业感。
*   **Typography (学术级排版与字体)**:
    *   **全局界面**: 使用现代但并不张扬的极简无衬线体，例如 `Geist` 或 `Satoshi`。保证多信息密度的舒适无压阅读体验。
    *   **高密集数据区**: 所有的坐标、序列数据、终端输入，严格要求使用 `JetBrains Mono` 字体，确保极高的空间对齐率和科学感。
*   **Spatial Composition (空间铺排)**:
    *   **去卡片化 (Cardless / Flush)**: 取消厚重卡片，采用更为现代和轻量的 “纸面上自然流淌” 的分栏。只使用极其宽裕的余白 (Padding) 和极细的灰线来规整。
    *   布局上方为功能控制区，下方宽屏扩展为数据流呈现区域。

## 2. Technical Stack

*   **生态体系**: Next.js 15 (App Router) + React 19。
*   **视觉构建**: Tailwind CSS v4，基于严谨的一套调色板，配合底层无头引擎 Radix UI / shadcn-ui 提供极其顺滑且无障碍(a11y)的 Select, Table, Input 等交互组件。

## 3. UI Component Structure

### 3.1 科研操控台 (Research Control Panel)
1. **物种与版本智能联动 (Species & Edition Selectors)**: 
    - 扁平且带有一组极细边框的 Select。基于 `/api/v1/assemblies` 获取的结果。
    - 选择框在发生改变或聚焦时，呈现点缀色光晕（而不是系统默认的大粗框）。
2. **文本坐标输入域 (Coordinate Input Area)**:
    - 灰白底色，配合等宽字体。左上角辅助说明文本明确列出支持的分隔形式：`chrom:start-end`、`chrom:start`、`chrom start`、`chrom start end`，其中 `chrom` 可带或不带 `chr` 前缀。
3. **科研报表呈现 (Data Report Workbench)**:
    - 基于原生 Table 封装，极致简洁的分割线风格。
    - 成功配对的坐标排版整齐并高亮显示；**Unmapped 或报错的数据不会简单隐藏，而是低对比度呈现，打上横线 (`strikethrough`)，旁边以暗红色迷你角标标注原因（如 deletion）**，保留了完整的科研溯源态度。

## 4. Frontend Logic Integration

**状态流转**:
1. 加载首页请求 `/api/v1/assemblies`。
2. JS 引擎解析坐标字符串，只支持以下 4 种分隔形式：
   `chrom:start-end`、`chrom:start`、`chrom start`、`chrom start end`。`chrom` 可带或不带 `chr` 前缀。
3. `POST /api/v1/liftover` 一次性并发获取结果。
4. 提供“下载为完整 JSON/CSV”等纯静态浏览器端导出功能。
