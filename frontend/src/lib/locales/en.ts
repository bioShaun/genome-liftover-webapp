export const en = {
  // Header
  title: "Genome Liftover",
  subtitle: "Multi-species genomic coordinate conversion powered by Chain alignments. Supports batch input up to 1,000 regions per request.",
  aboutLink: "Methods & Sources",

  // Configuration
  assemblyConfig: "Assembly Configuration",
  species: "Species",
  speciesPlaceholder: "e.g. maize, wheat",
  sourceBuild: "Source Build",
  sourcePlaceholder: "Source",
  targetBuild: "Target Build",
  targetPlaceholder: "Target",

  // Data Input
  dataInput: "Data Input",
  validSegments: (n: number) => `${n} valid segments`,
  inputPlaceholder: "chr1:1000-2000\n3B:8528404\nchr3 500000\n3B 8528404",
  supportedFormats: "Supported separators: chrom:start-end, chrom:start, chrom start, chrom start end. Chrom names may be chr1, 1, 3B, or chr3B.",

  // Buttons
  executeLiftover: "Execute Liftover",
  translating: "Translating...",
  copyTsv: "Copy TSV",

  // Results
  analysisOutput: "Analysis Output",
  awaitingTitle: "Awaiting translation tasks.",
  awaitingSubtitle: "Provide coordinates in the terminal on the left to securely map them between assemblies.",
  inputGenome: "Input Genome",
  inputRegion: "Input Region",
  status: "Status",
  outputGenome: "Output Genome",
  mappedOutput: "Mapped Output",
  detailsError: "Details / Error",
  mappedFlawlessly: "Mapped flawlessly",
  indirectConversion: "Indirect conversion via intermediate assembly",

  // Toast messages
  loadFailed: "Failed to load assembly configurations.",
  selectRequired: "Please select species, source, and target assemblies.",
  noValidCoords: "No valid coordinates found. Supported separators: chrom:start-end, chrom:start, chrom start, chrom start end. Chrom names may be chr1, 1, 3B, or chr3B.",
  maxCoords: "Maximum 1000 coordinates allowed per request.",
  convertSuccess: (n: number) => `Successfully converted ${n} coordinates.`,
  convertError: "An error occurred during conversion.",
  copiedClipboard: "Copied to clipboard as TSV",

  // File upload
  uploadFile: "Upload File",
  fileTooLarge: "File size cannot exceed 2MB",
  downloadTsv: "Download TSV",
};
