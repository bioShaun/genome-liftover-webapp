/**
 * Genomic coordinate input parser.
 *
 * Matches formats like:
 *   chr1:1000-2000
 *   3B 8528404
 *   chr3A:1000
 */

export interface CoordinateInput {
  chrom: string;
  start: number;
  end: number;
}

const CHROM_PATTERN = String.raw`((?:chr)?[a-zA-Z0-9_.-]+)`;
const COLON_COORD_REGEX = new RegExp(`^${CHROM_PATTERN}:(\\d+)(?:-(\\d+))?$`, "i");
const SPACE_COORD_REGEX = new RegExp(`^${CHROM_PATTERN}\\s+(\\d+)(?:\\s+(\\d+))?$`, "i");

function buildCoordinate(chrom: string, startText: string, endText?: string): CoordinateInput {
  const start = parseInt(startText, 10);
  const end = endText ? parseInt(endText, 10) : start;

  return {
    chrom,
    start: Math.min(start, end),
    end: Math.max(start, end),
  };
}

export function parseInputLine(line: string): CoordinateInput | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  const colonMatch = trimmed.match(COLON_COORD_REGEX);
  if (colonMatch) {
    return buildCoordinate(colonMatch[1], colonMatch[2], colonMatch[3]);
  }

  const spaceMatch = trimmed.match(SPACE_COORD_REGEX);
  if (spaceMatch) {
    return buildCoordinate(spaceMatch[1], spaceMatch[2], spaceMatch[3]);
  }

  return null;
}

export function parseInputText(text: string): CoordinateInput[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const results: CoordinateInput[] = [];

  for (const line of lines) {
    const coordinate = parseInputLine(line);
    if (coordinate) {
      results.push(coordinate);
    }
  }
  return results;
}
