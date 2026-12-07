import { describe, expect, test } from "bun:test";
import {
  GROUPS,
  GUIDE,
  guideFor,
  missingGuideEntries,
  renderFlow,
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

  test("the flowchart links every skill and group question to its table entry", () => {
    const flow = renderFlow();
    for (const group of GROUPS) {
      expect(flow).toContain(`href="#group-${group.id}"`);
      expect(flow).toContain(group.question);
    }
    for (const name of Object.keys(GUIDE)) expect(flow).toContain(`href="#skill-${name}"`);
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
