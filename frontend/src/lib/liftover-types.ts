import type { CoordinateInput } from "./parse-input";
export type { CoordinateInput } from "./parse-input";
export { parseInputLine, parseInputText } from "./parse-input";

export interface AssemblyPair {
  species: string;
  source: string;
  target: string;
  direct: boolean;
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
