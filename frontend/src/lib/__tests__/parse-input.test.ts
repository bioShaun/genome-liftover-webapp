import { describe, it, expect } from "vitest";
import { parseInputText } from "@/lib/parse-input";

describe("parseInputText", () => {
  it("parses chr1:1000-2000 (preserves chr prefix)", () => {
    const result = parseInputText("chr1:1000-2000");
    expect(result).toEqual([{ chrom: "chr1", start: 1000, end: 2000 }]);
  });

  it("parses chr3 500000 600000 (space-separated)", () => {
    const result = parseInputText("chr3 500000 600000");
    expect(result).toEqual([{ chrom: "chr3", start: 500000, end: 600000 }]);
  });

  it("parses single-point coordinate 1  1024", () => {
    const result = parseInputText("1  1024");
    expect(result).toEqual([{ chrom: "1", start: 1024, end: 1024 }]);
  });

  it("parses chr3A:1000-2000 (multi-char chrom suffix)", () => {
    const result = parseInputText("chr3A:1000-2000");
    expect(result).toEqual([{ chrom: "chr3A", start: 1000, end: 2000 }]);
  });

  it("parses chr3B 8528404 (wheat chromosome)", () => {
    const result = parseInputText("chr3B 8528404");
    expect(result).toEqual([{ chrom: "chr3B", start: 8528404, end: 8528404 }]);
  });

  it("returns empty array for empty string", () => {
    expect(parseInputText("")).toEqual([]);
  });

  it("returns empty array for invalid line", () => {
    expect(parseInputText("hello world")).toEqual([]);
  });

  it("parses multiple lines with mixed valid/invalid", () => {
    const input = [
      "chr1:1000-2000",
      "not a coordinate",
      "chr5 300 400",
      "",
      "garbage",
      "2 5000",
    ].join("\n");

    const result = parseInputText(input);
    expect(result).toEqual([
      { chrom: "chr1", start: 1000, end: 2000 },
      { chrom: "chr5", start: 300, end: 400 },
      { chrom: "2", start: 5000, end: 5000 },
    ]);
  });
});
