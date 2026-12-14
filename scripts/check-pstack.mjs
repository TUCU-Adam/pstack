#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS_DIR = join(ROOT, "skills");
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ANTIGRAVITY_MANIFEST_KEYS = new Set([
  "name",
  "displayName",
  "version",
  "description",
  "author",
  "homepage",
  "repository",
  "logo",
  "suggestedPrompts",
  "disabled",
]);

const LEAK_CHECKS = [
  { label: ".cursor/ path", re: /\.cursor[/-]/ },
  { label: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { label: "cursor-team-kit", re: /cursor-team-kit/i },
  { label: "AskQuestion", re: /\bAskQuestion\b/ },
  { label: "generalPurpose", re: /\bgeneralPurpose\b/ },
  { label: "Cursor Task tool", re: /`Task`|\bTask (tool|subagent|call)\b/ },
  { label: "readonly: true/false", re: /readonly:\s*(true|false)/ },
  { label: "environment cloud/local", re: /environment:\s*"(cloud|local)"/ },
  { label: "cloud_base_branch", re: /cloud_base_branch/ },
  { label: "run_in_background", re: /run_in_background/ },
  { label: "Cursor model slug", re: /\b(claude-opus-5-5|claude-fable-5-2|gemini-4-neon|grok-\d)/ },
  { label: "Cursor automations", re: /api2\.cursor\.sh|Cursor [Aa]utomation|SendToUser|update_state/ },
  { label: "Cursor cloud agent", re: /Cursor cloud agent|\/in-cloud/i },
  { label: "Cursor Custom Mode", re: /\bCustom Mode\b|cursor\.com\/docs/ },
  { label: "Cursor built-ins", re: /Cursor's built-in|\/add-plugin pstack|\bcreate-skill\b/ },
  { label: "origin pr CLI", re: /\borigin pr\b/ },
  { label: "agent-transcripts path", re: /agent-transcripts/ },
  { label: "@cursor-skill pkg", re: /@cursor-skill\// },
];

const problems = [];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".DS_Store" || entry.name === "node_modules" || entry.name === ".git") continue;
    if (entry.name === "corpus" || entry.name === "lean-corpus") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

// 1. Validate dual manifests
const agyManifest = JSON.parse(readFileSync(join(ROOT, "plugin.json"), "utf8"));
const ccManifest = JSON.parse(readFileSync(join(ROOT, ".claude-plugin/plugin.json"), "utf8"));
for (const key of Object.keys(agyManifest)) {
  if (!ANTIGRAVITY_MANIFEST_KEYS.has(key)) {
    problems.push(`plugin.json has unsupported Antigravity key: ${key}`);
  }
}
if (agyManifest.name !== ccManifest.name) {
  problems.push(`manifest name mismatch: ${agyManifest.name} vs ${ccManifest.name}`);
}
if (agyManifest.version !== ccManifest.version) {
  problems.push(`manifest version mismatch: ${agyManifest.version} vs ${ccManifest.version}`);
}
if (agyManifest.logo && !existsSync(join(ROOT, agyManifest.logo))) {
  problems.push(`plugin.json logo missing: ${agyManifest.logo}`);
}

// 2. Validate skills frontmatter
const skillDirs = readdirSync(SKILLS_DIR).filter((d) => statSync(join(SKILLS_DIR, d)).isDirectory());
for (const dir of skillDirs) {
  const skillFile = join(SKILLS_DIR, dir, "SKILL.md");
  if (!existsSync(skillFile)) {
    problems.push(`skills/${dir} missing SKILL.md`);
    continue;
  }
  const text = readFileSync(skillFile, "utf8");
  const fm = text.match(/^---\n([\s\S]*?)\n---/)?.[1];
  if (!fm) {
    problems.push(`skills/${dir}/SKILL.md missing YAML frontmatter`);
    continue;
  }
  const name = fm.match(/^name:\s*(.*)$/m)?.[1]?.trim().replace(/^(["'])(.*)\1$/, "$2");
  if (name !== dir) {
    problems.push(`skills/${dir}/SKILL.md name ${JSON.stringify(name)} !== folder ${dir}`);
  }
  if (!SKILL_NAME.test(dir) || dir.length > 64) {
    problems.push(`skills/${dir} invalid skill name`);
  }
  if (!/^description:/m.test(fm)) {
    problems.push(`skills/${dir}/SKILL.md missing description`);
  }
  if (/^(icon|color|is_background):/m.test(fm)) {
    problems.push(`skills/${dir}/SKILL.md has Cursor-only frontmatter field`);
  }
}

// 3. Validate agent frontmatter
for (const file of readdirSync(join(ROOT, "agents")).filter((f) => f.endsWith(".md"))) {
  const text = readFileSync(join(ROOT, "agents", file), "utf8");
  const fm = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  if (/^(model|is_background):/m.test(fm)) {
    problems.push(`agents/${file} has hardcoded model/is_background frontmatter`);
  }
}

// 4. Check relative markdown links and Cursor leaks
const LINK = /\]\(([^)\s]+)\)/g;
for (const full of walk(ROOT)) {
  const rel = relative(ROOT, full);
  if (rel === "scripts/check-pstack.mjs") continue;
  const isText = /\.(md|json|sh|yaml|yml)$/.test(rel);
  if (!isText) continue;
  const text = readFileSync(full, "utf8");

  if (rel.endsWith(".md")) {
    const stripped = text.replace(/```[\s\S]*?```/g, "");
    for (const [, href] of stripped.matchAll(LINK)) {
      const target = href.replace(/[#?].*/, "");
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("<")) continue;
      if (target.includes("<")) continue;
      const resolved = posix.join(posix.dirname(rel.replaceAll("\\", "/")), target);
      if (resolved.startsWith("..") || !existsSync(join(ROOT, resolved))) {
        problems.push(`${rel} has broken link: ${href}`);
      }
    }
  }

  for (const { label, re } of LEAK_CHECKS) {
    if (re.test(text)) {
      problems.push(`${rel} leaks ${label}`);
    }
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log(`PASS: ${skillDirs.length} skills, 2 agents, dual manifests, zero broken links, zero Cursor leaks.`);
