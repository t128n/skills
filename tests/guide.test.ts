import { describe, expect, test } from "bun:test";
import {
  flowchartSource,
  GROUPS,
  GUIDE,
  guideFor,
  missingGuideEntries,
  renderFlowchartSvg,
  renderGuidePage,
} from "#lib/guide.ts";
import { NAME_RE } from "#lib/constants.ts";

describe("guide", () => {
  test("every entry names a real skill and belongs to a known group", () => {
    const groupIds = new Set(GROUPS.map((group) => group.id));
    for (const [name, entry] of Object.entries(GUIDE)) {
      expect(name).toMatch(NAME_RE);
      expect(groupIds.has(entry.group)).toBe(true);
      expect(entry.useWhen.length).toBeGreaterThan(0);
    }
    for (const group of GROUPS) {
      expect(Object.values(GUIDE).some((entry) => entry.group === group.id)).toBe(true);
    }
  });

  test("the flowchart contains every skill and every group question", () => {
    const source = flowchartSource();
    expect(source.startsWith("flowchart TD")).toBe(true);
    for (const group of GROUPS) expect(source).toContain(group.question);
    for (const name of Object.keys(GUIDE)) expect(source).toContain(`["${name}"]`);
  });

  test("renders the flowchart to inline SVG", () => {
    const svg = renderFlowchartSvg();
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("pele-flowchart");
  });

  test("renders a guide page with every group and no template placeholders", () => {
    const html = renderGuidePage();
    expect(html).not.toContain("{{");
    for (const group of GROUPS) expect(html).toContain(`id="group-${group.id}"`);
    for (const name of Object.keys(GUIDE)) expect(html).toContain(`id="skill-${name}"`);
    expect(html).toContain(guideFor("tdd").useWhen);
  });

  test("reports skills without a guide entry", () => {
    expect(missingGuideEntries(["tdd", "not-a-real-skill"])).toEqual(["not-a-real-skill"]);
    expect(missingGuideEntries(Object.keys(GUIDE))).toEqual([]);
  });

  test("unmapped skills get a fallback entry instead of breaking a build", () => {
    expect(guideFor("not-a-real-skill")).toEqual({ group: "other", useWhen: "No guide entry yet." });
  });
});
