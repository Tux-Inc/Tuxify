// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// The documentation lives in docs/ (docs/en, docs/fr, docs/assets, plus
// Home.md, _Sidebar.md and _Footer.md at its root) and is mirrored to the
// GitHub wiki of the repository, where every page sits at the same level.
//
//   node .github/scripts/docs-wiki.mjs check        # broken links, duplicate page names
//   node .github/scripts/docs-wiki.mjs build <dir>  # wiki files written to <dir>
//
// Links are written for the repository (relative paths to .md files, images
// and code); the build turns them into wiki links:
//   en/Deployment.md#backups          -> Deployment#backups
//   ../assets/png/architecture.png    -> assets/png/architecture.png
//   ../../backend/flows/src/runs      -> https://github.com/<repo>/tree/main/backend/flows/src/runs

import {
    cpSync,
    existsSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    statSync,
    writeFileSync,
} from "node:fs";
import { basename, dirname, join, posix, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");
const DOCS = join(ROOT, "docs");
const LANGUAGES = ["en", "fr"];
const REPOSITORY = process.env.GITHUB_REPOSITORY ?? "Tux-Inc/Tuxify";
const BRANCH = process.env.DOCS_BRANCH ?? "main";

/** Markdown files of the documentation, as paths relative to docs/. */
function pages() {
    const files = readdirSync(DOCS).filter((f) => f.endsWith(".md"));
    for (const language of LANGUAGES) {
        for (const file of readdirSync(join(DOCS, language))) {
            if (file.endsWith(".md")) files.push(`${language}/${file}`);
        }
    }
    return files.sort();
}

/** Wiki page name of a documentation file: its name without .md. */
const pageName = (file) => basename(file, ".md");

/**
 * Applies `rewrite` to the target of every Markdown link and image, and to
 * the src of HTML images, outside code blocks and inline code.
 */
function mapLinks(markdown, rewrite) {
    return markdown
        .split(/(^```[\s\S]*?^```$)/m)
        .map((part, index) => {
            if (index % 2 === 1) return part; // fenced code block
            return part
                .split(/(`[^`\n]*`)/)
                .map((chunk, i) =>
                    i % 2 === 1
                        ? chunk
                        : chunk
                              .replace(
                                  /(\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g,
                                  (_, open, target, close) =>
                                      open + rewrite(target) + close,
                              )
                              .replace(
                                  /(<img\s[^>]*src=")([^"]+)(")/g,
                                  (_, open, target, close) =>
                                      open + rewrite(target) + close,
                              ),
                )
                .join("");
        })
        .join("");
}

const isExternal = (target) =>
    /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#");

/** Repository path (posix) a relative link of `file` points to, and its anchor. */
function resolveTarget(file, target) {
    const [path, anchor] = target.split("#");
    const absolute = resolve(DOCS, dirname(file), decodeURIComponent(path));
    return {
        path: relative(ROOT, absolute).split("\\").join(posix.sep),
        absolute,
        anchor: anchor === undefined ? "" : `#${anchor}`,
    };
}

function wikiTarget(file, target) {
    if (isExternal(target)) return target;
    const { path, absolute, anchor } = resolveTarget(file, target);
    if (path.startsWith("docs/") && path.endsWith(".md")) {
        return pageName(path) + anchor;
    }
    if (path.startsWith("docs/assets/")) {
        return path.slice("docs/".length) + anchor;
    }
    const kind =
        existsSync(absolute) && statSync(absolute).isDirectory()
            ? "tree"
            : "blob";
    return `https://github.com/${REPOSITORY}/${kind}/${BRANCH}/${path}${anchor}`;
}

function check() {
    const problems = [];
    const seen = new Map();
    for (const file of pages()) {
        const name = pageName(file);
        if (seen.has(name)) {
            problems.push(
                `${file}: page name "${name}" is also used by ${seen.get(name)} (the wiki has a single level)`,
            );
        }
        seen.set(name, file);
        mapLinks(readFileSync(join(DOCS, file), "utf8"), (target) => {
            if (!isExternal(target)) {
                const { path, absolute } = resolveTarget(file, target);
                if (!existsSync(absolute)) {
                    problems.push(`${file}: broken link ${target} (${path})`);
                } else if (
                    !absolute.startsWith(ROOT + "/") &&
                    absolute !== ROOT
                ) {
                    problems.push(`${file}: ${target} is outside the repository`);
                }
            }
            return target;
        });
    }
    for (const language of LANGUAGES) {
        const other = LANGUAGES.filter((l) => l !== language);
        const count = readdirSync(join(DOCS, language)).length;
        for (const o of other) {
            const otherCount = readdirSync(join(DOCS, o)).length;
            if (count !== otherCount) {
                problems.push(
                    `docs/${language} has ${count} pages, docs/${o} ${otherCount}: every page exists in both languages`,
                );
            }
        }
    }
    if (problems.length > 0) {
        console.error(problems.join("\n"));
        process.exit(1);
    }
    console.log(`${seen.size} pages, links OK`);
}

function build(outDir) {
    mkdirSync(outDir, { recursive: true });
    for (const file of pages()) {
        const markdown = readFileSync(join(DOCS, file), "utf8");
        writeFileSync(
            join(outDir, `${pageName(file)}.md`),
            mapLinks(markdown, (target) => wikiTarget(file, target)),
        );
    }
    if (existsSync(join(DOCS, "assets"))) {
        cpSync(join(DOCS, "assets"), join(outDir, "assets"), {
            recursive: true,
        });
    }
    console.log(`${pages().length} pages written to ${outDir}`);
}

const [command, outDir] = process.argv.slice(2);
if (command === "check") {
    check();
} else if (command === "build" && outDir) {
    build(resolve(outDir));
} else {
    console.error("usage: docs-wiki.mjs check | build <dir>");
    process.exit(2);
}
