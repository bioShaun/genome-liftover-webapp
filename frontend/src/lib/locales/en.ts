export const en = {
  // Header
  title: "Genome Liftover.",
  subtitle: "High-precision reference assembly coordinate translation. Backed by memory-cached chain alignments for instantaneous batch processing.",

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
  inputPlaceholder: "chr1:1000-2000\nchr1:1000\nchr3 500000\nchr3 500000 600000",
  supportedFormats: "Supported formats: chr1:1000-2000, chr1:1000, chr3 500000, chr3 500000 600000",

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

  // Toast messages
  loadFailed: "Failed to load assembly configurations.",
  selectRequired: "Please select species, source, and target assemblies.",
  noValidCoords: "No valid coordinates found. Supported formats: chr1:1000-2000, chr1:1000, chr3 500000, chr3 500000 600000",
  maxCoords: "Maximum 1000 coordinates allowed per request.",
  convertSuccess: (n: number) => `Successfully converted ${n} coordinates.`,
  convertError: "An error occurred during conversion.",
  copiedClipboard: "Copied to clipboard as TSV",

  // File upload
  uploadFile: "Upload File",
  fileTooLarge: "File size cannot exceed 2MB",
  downloadTsv: "Download TSV",
};
