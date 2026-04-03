export interface AssemblyPair {
  species: string;
  source: string;
  target: string;
}

export type DisplayStyle = "bare" | "chr";

export interface SpeciesDisplayConfig {
  display_style: DisplayStyle;
}

export type SpeciesConfigMap = Record<string, SpeciesDisplayConfig>;

export interface AssembliesResponse {
  assemblies: AssemblyPair[];
  species_config: SpeciesConfigMap;
}

export interface CoordinateInput {
  chrom: string;
  start: number;
  end: number;
}

export interface CoordinateOutput {
  chrom: string;
  start: number;
  end: number;
}

export interface LiftoverResultItem {
  input: CoordinateInput;
  output: CoordinateOutput | null;
  success: boolean;
  error: string | null;
}

export const API_BASE_URL = "/api/v1";

// Matches: chr1:1000-2000, 1 1000 2000, chr3A:1000, etc.
export const COORD_REGEX = /^([a-zA-Z0-9_.-]+)[\s:-]+(\d+)(?:[\s:-]+(\d+))?$/i;

export function parseInputText(text: string): CoordinateInput[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const results: CoordinateInput[] = [];

  for (const line of lines) {
    const match = line.match(COORD_REGEX);
    if (!match) continue;

    const chrom = match[1];
    const start = parseInt(match[2], 10);
    const end = match[3] ? parseInt(match[3], 10) : start;

    results.push({
      chrom,
      start: Math.min(start, end),
      end: Math.max(start, end),
    });
  }
  return results;
}

export function formatChromForDisplay(
  species: string,
  chrom: string,
  speciesConfig: SpeciesConfigMap
): string {
  const displayStyle = speciesConfig[species]?.display_style;
  if (displayStyle === "bare") {
    return chrom.replace(/^chr/i, "");
  }
  if (displayStyle === "chr") {
    return /^chr/i.test(chrom) ? chrom : `chr${chrom}`;
  }
  return chrom;
}
