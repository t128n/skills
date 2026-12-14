import { readFileSync } from "node:fs";
import { PUBLIC_URL, WELL_KNOWN } from "#lib/constants.ts";

/** A question the reader answers to narrow down a group of skills. */
export interface GuideGroup {
  id: string;
  title: string;
  question: string;
}

export const GROUPS: GuideGroup[] = [
  { id: "decide", title: "Plan & decide", question: "Planning or deciding?" },
  { id: "build", title: "Build & debug", question: "Building or debugging code?" },
  { id: "review", title: "Review & ship", question: "Reviewing or shipping?" },
  { id: "write", title: "Write & communicate", question: "Writing prose or a document?" },
  { id: "research", title: "Research & learn", question: "Researching or learning?" },
  { id: "setup", title: "Set up & maintain", question: "Setting something up?" },
  { id: "tools", title: "Tools & desktop", question: "Using a tool or the desktop?" },
];

export interface GuideEntry {
  group: string;
  useWhen: string;
}

/**
 * Curated "use when" guidance for every skill in the pack.
 * A skill without an entry fails the build, so the guide never goes stale silently.
 */
export const GUIDE: Record<string, GuideEntry> = {
  "ask-matt": { group: "decide", useWhen: "You don't know which skill or flow fits the situation." },
  grilling: { group: "decide", useWhen: "You want a plan, decision or idea stress-tested." },
  "grill-me": { group: "decide", useWhen: "You have a rough plan and want it sharpened by interview." },
  "grill-with-docs": { group: "decide", useWhen: "The interview should also produce ADRs and a glossary." },
  "loop-me": { group: "decide", useWhen: "You want to spec out a workflow you intend to build." },
  wayfinder: { group: "decide", useWhen: "The work is bigger than one session and needs a shared map." },
  "to-questionnaire": { group: "decide", useWhen: "You can't answer a decision yourself and need someone else to." },
  "wait-what": { group: "decide", useWhen: "The last answer missed and you want it re-pitched." },
  "to-spec": { group: "decide", useWhen: "You finished discussing and want a spec in the tracker." },
  "to-issue": { group: "decide", useWhen: "You have a discussion, note or defect to turn into an issue." },
  "to-tickets": { group: "decide", useWhen: "A plan or spec needs to become ordered, tracer-bullet tickets." },
  triage: { group: "decide", useWhen: "Incoming issues or external PRs need sorting and a brief." },
  "software-factory": { group: "decide", useWhen: "You are designing the tasks and services of a software factory." },
  lplan: { group: "decide", useWhen: "You want alignment on what to build and how, as numbered proposals, before any code changes." },

  implement: { group: "build", useWhen: "You have a spec or tickets and want the work built." },
  "implement-spec": { group: "build", useWhen: "The output of to-spec or to-tickets should become code." },
  tdd: { group: "build", useWhen: "You want a feature or bugfix built test-first." },
  prototype: { group: "build", useWhen: "You need a throwaway to answer a design question." },
  simplify: { group: "build", useWhen: "Code works but carries needless concepts, state or indirection." },
  "api-design": { group: "build", useWhen: "You are designing or auditing an API or module boundary." },
  "first-principles": { group: "build", useWhen: "A limit looks fixed but may only be a workaround." },
  "codebase-design": { group: "build", useWhen: "You are shaping a module interface or looking for seams." },
  "improve-codebase-architecture": { group: "build", useWhen: "You want deepening opportunities across a codebase." },
  "domain-modeling": { group: "build", useWhen: "You are naming concepts, writing a glossary or recording an ADR." },
  "diagnosing-bugs": { group: "build", useWhen: "Something is broken, failing or slow." },
  "engineering-principles": { group: "build", useWhen: "Nontrivial code involves state, I/O, concurrency or retries." },
  "extract-taste": { group: "build", useWhen: "A site, image or video should become a measured taste canvas to build from." },
  "refine-taste": { group: "build", useWhen: "An existing taste canvas should move closer to its source, version by version." },
  "create-design-md": { group: "build", useWhen: "A product's design language should become a DESIGN.md for coding agents." },
  "improve-ui": { group: "build", useWhen: "A UI surface needs an audit and plans for verified issues." },
  "no-slop-ui": { group: "build", useWhen: "Building or auditing a dashboard, form or table that must not look AI-generated." },

  "code-review": { group: "review", useWhen: "You want a branch, PR or WIP diff reviewed against standards and spec." },
  rmslop: { group: "review", useWhen: "You want AI-written changes cleaned up without behavior changes." },
  "review-harness": { group: "review", useWhen: "You want a read-only checkup of your agent setup and its instructions." },
  "review-fundamentals": { group: "review", useWhen: "You want a codebase scanned for engineering-fundamentals symptoms before agent-built changes." },
  "review-prompts": { group: "review", useWhen: "Instruction files or prompts feel stale, bloated or contradictory." },
  "web-design-guidelines": { group: "review", useWhen: "You are reviewing UI, accessibility or UX." },
  "ui-copy-guidelines": { group: "review", useWhen: "UI text narrates itself and should be cut to labels and data." },
  retro: { group: "review", useWhen: "You want to reflect on how a coding session went." },
  github: { group: "review", useWhen: "A task touches issues, PRs, checks or review threads." },
  pr: { group: "review", useWhen: "You are writing a PR body." },

  "write-briefing": { group: "write", useWhen: "Notes must become a briefing for a specific audience." },
  "write-daily": { group: "write", useWhen: "You need your daily standup as a 3P update." },
  "write-documentation": { group: "write", useWhen: "Official technical docs need writing or revision." },
  "write-ics": { group: "write", useWhen: "You need a calendar file for events or reminders." },
  "write-meeting-notes": { group: "write", useWhen: "Rough notes or a transcript must become accurate minutes." },
  "write-message": { group: "write", useWhen: "You explicitly want a message drafted in your name." },
  "write-rfc": { group: "write", useWhen: "A consequential change needs an RFC before deciding." },
  "writing-guidelines": { group: "write", useWhen: "Docs or prose need a style and voice review." },
  "german-writing-guidelines": { group: "write", useWhen: "The document is German." },
  "writing-beats": { group: "write", useWhen: "Raw material should become a journey of beats." },
  "writing-fragments": { group: "write", useWhen: "You are still mining fragments, no structure yet." },
  "writing-shape": { group: "write", useWhen: "Raw material is ready to become an article." },
  "writing-for-agents": { group: "write", useWhen: "You are writing skills or editing AGENTS.md." },
  "perfect-docs": { group: "write", useWhen: "You are structuring, auditing or checking a docs site." },

  research: { group: "research", useWhen: "A question needs primary-source research saved to the repo." },
  teach: { group: "research", useWhen: "You want to learn a skill or concept in this workspace." },
  opensrc: { group: "research", useWhen: "You need a dependency's actual source, not just its types." },
  defuddle: { group: "research", useWhen: "An HTML page should become clean Markdown." },
  "find-skills": { group: "research", useWhen: "You want to discover or install a skill for a capability." },

  "setup-daily": { group: "setup", useWhen: "The daily standup config is missing or should change." },
  "setup-dream": { group: "setup", useWhen: "You want dream enabled once per repo." },
  "setup-writing-style": { group: "setup", useWhen: "The personal writing style file is missing or outdated." },
  "setup-matt-pocock-skills": { group: "setup", useWhen: "A repo is not yet configured for the engineering skills." },
  "conventional-workflows": { group: "setup", useWhen: "CI workflow files, jobs or required checks need naming." },
  "conventional-workspace": { group: "setup", useWhen: "A repo, resource or temp artifact needs its conventional place." },
  dream: { group: "setup", useWhen: "Session transcripts should be consolidated into the wiki." },
  "skill-creator": { group: "setup", useWhen: "You are creating, editing, evaluating or optimizing a skill." },
  wizard: { group: "setup", useWhen: "A human must perform setup steps the agent cannot." },

  "agent-desktop": { group: "tools", useWhen: "You must operate a desktop app through accessibility." },
  webreel: { group: "tools", useWhen: "You want a scripted browser demo video." },
  "narrated-video": { group: "tools", useWhen: "You want a narrated screen recording with voiceover and karaoke subtitles." },
  "filming-software": { group: "tools", useWhen: "Software needs a product film that looks shot through a lens." },
  "photographing-software": { group: "tools", useWhen: "Software needs a photographic product image on a real-looking device." },
  "device-frames": { group: "tools", useWhen: "A screenshot, video or mockup goes inside device hardware." },
  "session-reels": { group: "tools", useWhen: "Past coding sessions should become a swipeable reel feed." },
  handoff: { group: "tools", useWhen: "Another agent should continue from a compacted handoff." },
  ea: { group: "tools", useWhen: "You want an executive assistant that delegates work and remembers it in a wiki." },
  "remotion-best-practices": { group: "tools", useWhen: "You are starting any Remotion video work and need the skill router." },
  "remotion-create": { group: "tools", useWhen: "You are creating a new Remotion video project." },
  "remotion-markup": { group: "tools", useWhen: "You are writing composition content, animation or effects." },
  "remotion-interactivity": { group: "tools", useWhen: "Layers, timing and styles must stay editable in Remotion Studio." },
  "remotion-elements": { group: "tools", useWhen: "A video needs ready-made titles, backgrounds, charts or caption styles." },
  "remotion-render": { group: "tools", useWhen: "You are exporting a video, still image or timeline." },
  "remotion-studio": { group: "tools", useWhen: "You want to preview a Remotion video." },
  "remotion-upgrade": { group: "tools", useWhen: "Remotion and its related packages need upgrading." },
  "remotion-captions": { group: "tools", useWhen: "A video needs transcribing, displaying or animating captions." },
  "remotion-docs": { group: "tools", useWhen: "You need to search the Remotion documentation." },
  "remotion-maps": { group: "tools", useWhen: "You are animating a map in Remotion." },
  "remotion-multimedia": { group: "tools", useWhen: "You need media handling through Mediabunny." },
  "remotion-saas": { group: "tools", useWhen: "You are building an app with Remotion." },
  "remotion-license": { group: "tools", useWhen: "You have Remotion licensing questions or team management." },
};

export function guideFor(name: string): GuideEntry {
  // Fallback keeps builds of fixture projects working; `skills:verify` fails the
  // real pack when any skill still lacks an entry.
  return GUIDE[name] ?? { group: "other", useWhen: "No guide entry yet." };
}

/** Names in the pack that still need a curated GUIDE entry. Checked by `skills:verify`. */
export function missingGuideEntries(names: string[]): string[] {
  return names.filter((name) => !GUIDE[name]).sort();
}

function skillsInGroup(group: string): string[] {
  return Object.keys(GUIDE)
    .filter((name) => GUIDE[name].group === group)
    .sort();
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * The flowchart as plain HTML: the questions run top to bottom, each "yes" branches
 * to its skills and "no" moves on. It wraps to the page width and needs no JavaScript.
 */
export function renderFlow(): string {
  const steps = GROUPS.filter((group) => skillsInGroup(group.id).length > 0)
    .map((group) => {
      const skills = skillsInGroup(group.id)
        .map((name) => `<li><a href="#skill-${name}"><code>${escapeHtml(name)}</code></a></li>`)
        .join("");
      return `<li>
                    <a class="flow-question" href="#group-${group.id}">${escapeHtml(group.question)}</a>
                    <span class="flow-yes">yes</span>
                    <ul class="flow-skills">${skills}</ul>
                    <span class="flow-no">no</span>
                </li>`;
    })
    .join("\n                ");
  return `<p class="flow-end">What are you doing?</p>
            <ol class="flow">
                ${steps}
            </ol>
            <p class="flow-end">Browse the tables below</p>`;
}

function renderSections(): string {
  return GROUPS.filter((group) => skillsInGroup(group.id).length > 0)
    .map((group) => {
      const rows = skillsInGroup(group.id)
        .map(
          (name) =>
            `<tr id="skill-${name}"><th scope="row"><code>${escapeHtml(name)}</code></th><td>${escapeHtml(guideFor(name).useWhen)}</td></tr>`,
        )
        .join("\n                        ");
      return `<section id="group-${group.id}">
                    <h2>${escapeHtml(group.title)}</h2>
                    <table>
                        <thead>
                            <tr>
                                <th scope="col">Skill</th>
                                <th scope="col">Use when</th>
                            </tr>
                        </thead>
                        <tbody>
                        ${rows}
                        </tbody>
                    </table>
                </section>`;
    })
    .join("\n                ");
}

function readAsset(name: string): string {
  return readFileSync(new URL(name, import.meta.url), "utf8");
}

/** The guide page: the flowchart, then every skill grouped with its "use when". */
export function renderGuidePage(): string {
  return readAsset("./guide.html")
    .replaceAll("{{PUBLIC_URL}}", PUBLIC_URL)
    .replace("{{HEADER}}", readAsset("./header.html"))
    .replaceAll("{{INDEX_URL}}", `${WELL_KNOWN}/index.json`)
    .replace("{{FLOW}}", renderFlow())
    .replace("{{SECTIONS}}", renderSections())
    .replace("{{YEAR}}", String(new Date().getFullYear()));
}
