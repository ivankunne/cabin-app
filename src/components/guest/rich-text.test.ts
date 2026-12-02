import { describe, expect, it } from "vitest";
import { parseBlocks } from "./rich-text";

describe("parseBlocks", () => {
  it("splits paragraphs, bullet lists and numbered steps", () => {
    const blocks = parseBlocks(
      "Velkommen!\nGod tur.\n\n- Ta med sengetøy\n• Håndklær\n\n1. Slå på bryteren\n2) Vent 45 min",
    );
    expect(blocks).toEqual([
      { type: "p", lines: ["Velkommen!", "God tur."] },
      { type: "ul", items: ["Ta med sengetøy", "Håndklær"] },
      { type: "ol", items: ["Slå på bryteren", "Vent 45 min"] },
    ]);
  });

  it("never interprets HTML", () => {
    const blocks = parseBlocks("<script>alert(1)</script>");
    expect(blocks).toEqual([{ type: "p", lines: ["<script>alert(1)</script>"] }]);
  });

  it("ignores empty input", () => {
    expect(parseBlocks("\n\n  \n")).toEqual([]);
  });
});
