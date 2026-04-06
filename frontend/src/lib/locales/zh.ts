export const zh = {
  // Header
  title: "基因组坐标转换",
  subtitle: "基于 Chain 比对文件的多物种基因组坐标转换工具，支持批量输入，单次最多 1,000 个区间。",
  aboutLink: "方法与数据来源",

  // Configuration
  assemblyConfig: "基因组配置",
  species: "物种",
  speciesPlaceholder: "例如 maize, wheat",
  sourceBuild: "源基因组版本",
  sourcePlaceholder: "选择源版本",
  targetBuild: "目标基因组版本",
  targetPlaceholder: "选择目标版本",

  // Data Input
  dataInput: "数据输入",
  validSegments: (n: number) => `${n} 个有效片段`,
  inputPlaceholder: "chr1:1000-2000\n3B:8528404\nchr3 500000\n3B 8528404",
  supportedFormats: "支持的分隔形式：chrom:start-end、chrom:start、chrom start、chrom start end。染色体名可以是 chr1、1、3B 或 chr3B。",

  // Buttons
  executeLiftover: "执行坐标转换",
  translating: "转换中...",
  copyTsv: "复制 TSV",

  // Results
  analysisOutput: "分析结果",
  awaitingTitle: "等待转换任务。",
  awaitingSubtitle: "在左侧输入框中提供坐标，即可在不同基因组版本间进行坐标映射。",
  inputGenome: "输入基因组",
  inputRegion: "输入区域",
  status: "状态",
  outputGenome: "输出基因组",
  mappedOutput: "映射结果",
  detailsError: "详情 / 错误",
  mappedFlawlessly: "映射成功",
  indirectConversion: "经中间版本间接转换",

  // Toast messages
  loadFailed: "加载基因组配置失败。",
  selectRequired: "请选择物种、源版本和目标版本。",
  noValidCoords: "未找到有效坐标。支持的分隔形式：chrom:start-end、chrom:start、chrom start、chrom start end。染色体名可以是 chr1、1、3B 或 chr3B。",
  maxCoords: "每次请求最多支持 1000 个坐标。",
  convertSuccess: (n: number) => `成功转换 ${n} 个坐标。`,
  convertError: "转换过程中发生错误。",
  copiedClipboard: "已复制到剪贴板（TSV 格式）",

  // File upload
  uploadFile: "上传文件",
  fileTooLarge: "文件大小不能超过 2MB",
  downloadTsv: "下载 TSV",
};
