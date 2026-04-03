import { describe, expect, it } from "vitest";

import { formatChromForDisplay, type SpeciesConfigMap } from "@/lib/liftover-types";

const speciesConfig: SpeciesConfigMap = {
  maize: { display_style: "bare" },
  wheat: { display_style: "bare" },
};

describe("formatChromForDisplay", () => {
  it("formats maize chr-prefixed names to bare names", () => {
    expect(formatChromForDisplay("maize", "chr1", speciesConfig)).toBe("1");
  });

  it("formats wheat chr-prefixed names to bare names", () => {
    expect(formatChromForDisplay("wheat", "chr3B", speciesConfig)).toBe("3B");
  });

  it("keeps already-bare names unchanged", () => {
    expect(formatChromForDisplay("wheat", "3B", speciesConfig)).toBe("3B");
  });

  it("leaves unknown species unchanged", () => {
    expect(formatChromForDisplay("rice", "chr4", speciesConfig)).toBe("chr4");
  });
});
