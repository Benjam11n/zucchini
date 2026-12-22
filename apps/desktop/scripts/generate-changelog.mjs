import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const workspaceRoot = path.resolve(import.meta.dirname, "../../..");
const changelogPath = path.join(workspaceRoot, "CHANGELOG.md");
const CHANGELOG_HEADER =
  "# Changelog\n\nAll notable changes to this project will be documented in this file.\n";
const COMMIT_CATEGORIES = {
  chore: "Maintenance",
  docs: "Documentation",
  feat: "Features",
  fix: "Fixes",
  refactor: "Refactors",
};
const CATEGORY_ORDER = [
  "Features",
  "Fixes",
  "Refactors",
  "Documentation",
  "Maintenance",
  "Other",
];

const { values: args } = parseArgs({
  options: {
    output: { type: "string" },
    tag: { type: "string" },
    version: { type: "string" },
    "write-changelog": { type: "boolean" },
  },
});
const version =
  args.version ?? JSON.parse(readFileSync("package.json", "utf-8")).version;
const tag = args.tag ?? `v${version}`;
const previousTag = gitLines(
  "for-each-ref",
  "--sort=-creatordate",
  "--format=%(refname:short)",
  "refs/tags"
).find((value) => value !== tag);

const releaseSubjects = new Set([
  `chore: release ${tag}`,
  `chore: release ${version}`,
  `chore: bump version to ${version}`,
]);
const commits = gitLines(
  "log",
  "--pretty=format:%s",
  previousTag ? `${previousTag}..HEAD` : "HEAD"
)
  .filter((subject) => !releaseSubjects.has(subject.toLowerCase()))
  .map(parseCommit);
if (commits.length === 0) {
  throw new Error(`No commits found since ${previousTag ?? "the first one"}.`);
}

const sections = CATEGORY_ORDER.flatMap((category) => {
  const items = commits.filter((commit) => commit.category === category);
  return items.length > 0
    ? [
        [`### ${category}`, ...items.map(({ summary }) => `- ${summary}`)].join(
          "\n"
        ),
      ]
    : [];
});
const notes = [
  `## ${version} - ${new Date().toISOString().slice(0, 10)}`,
  previousTag
    ? `Changes since \`${previousTag}\`.`
    : "Initial tracked release notes.",
  ...sections,
].join("\n\n");

if (args["write-changelog"]) {
  writeChangelog();
}
if (args.output) {
  writeFileSync(args.output, `${notes}\n`);
} else {
  console.log(notes);
}

function gitLines(...gitArgs) {
  return execFileSync("git", gitArgs, {
    cwd: workspaceRoot,
    encoding: "utf-8",
  })
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseCommit(subject) {
  const match = /^(?<type>[a-z]+)(?:\(.+\))?:\s*(?<summary>.+)$/iu.exec(
    subject
  );
  const summary = match?.groups.summary ?? subject;
  return {
    category: COMMIT_CATEGORIES[match?.groups.type.toLowerCase()] ?? "Other",
    summary: summary.charAt(0).toUpperCase() + summary.slice(1),
  };
}

/** Puts these notes first, replacing any earlier notes for this version. */
function writeChangelog() {
  const existing = existsSync(changelogPath)
    ? readFileSync(changelogPath, "utf-8")
    : "";
  const releases = existing
    .replace(CHANGELOG_HEADER, "")
    .split(/^(?=## )/mu)
    .map((release) => release.trim())
    .filter((release) => release && !release.startsWith(`## ${version} - `));

  writeFileSync(
    changelogPath,
    `${[CHANGELOG_HEADER.trim(), notes, ...releases].join("\n\n")}\n`
  );
}
