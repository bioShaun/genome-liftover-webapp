import { describe, it, expect } from "vitest";
import { parseInputText } from "@/lib/parse-input";

describe("parseInputText", () => {
  it("parses chr1:1000-2000", () => {
    const result = parseInputText("chr1:1000-2000");
    expect(result).toEqual([{ chrom: "chr1", start: 1000, end: 2000 }]);
  });

  it("parses chr1:1000 as a single-point coordinate", () => {
    const result = parseInputText("chr1:1000");
    expect(result).toEqual([{ chrom: "chr1", start: 1000, end: 1000 }]);
  });

  it("parses 3B:8528404 without a chr prefix", () => {
    const result = parseInputText("3B:8528404");
    expect(result).toEqual([{ chrom: "3B", start: 8528404, end: 8528404 }]);
  });

  it("parses chr3 500000 as a single-point space-separated coordinate", () => {
    const result = parseInputText("chr3 500000");
    expect(result).toEqual([{ chrom: "chr3", start: 500000, end: 500000 }]);
  });

  it("parses 3B 8528404 without a chr prefix", () => {
    const result = parseInputText("3B 8528404");
    expect(result).toEqual([{ chrom: "3B", start: 8528404, end: 8528404 }]);
  });

  it("parses chr3 500000 600000", () => {
    const result = parseInputText("chr3 500000 600000");
    expect(result).toEqual([{ chrom: "chr3", start: 500000, end: 600000 }]);
  });

  it("returns empty array for empty string", () => {
    expect(parseInputText("")).toEqual([]);
  });

  it("rejects invalid text", () => {
    expect(parseInputText("hello world")).toEqual([]);
  });

  it("rejects chr1-1000", () => {
    expect(parseInputText("chr1-1000")).toEqual([]);
  });

  it("rejects chr1-1000-2000", () => {
    expect(parseInputText("chr1-1000-2000")).toEqual([]);
  });

  it("parses multiple lines with mixed valid and invalid entries", () => {
    const input = [
      "chr1:1000-2000",
      "chr1:1000",
      "invalid",
      "3B:8528404",
      "",
      "chr1-1000",
      "3B 8528404",
      "chr3 500000 600000",
    ].join("\n");

    const result = parseInputText(input);
    expect(result).toEqual([
      { chrom: "chr1", start: 1000, end: 2000 },
      { chrom: "chr1", start: 1000, end: 1000 },
      { chrom: "3B", start: 8528404, end: 8528404 },
      { chrom: "3B", start: 8528404, end: 8528404 },
      { chrom: "chr3", start: 500000, end: 600000 },
    ]);
  });
});
