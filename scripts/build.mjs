// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["monster", "pizza", "rex", "cat", "sweater", "yoga"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css") + read("src/web/print.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: shadowpin
description: Make a shadow puppet show with real jointed puppets. You write a short funny play and draw the puppets from simple shapes; the program checks joints, holes and sticks, performs the play on a page, and prints the parts in real size. Use when someone asks for shadow puppets, a shadow theatre, a jointed paper puppet, a puppet play to print, or a rainy day craft for children.
license: MIT
---

# shadowpin

You write the play and draw the puppets in a JSON recipe. The shadowpin program makes every joint line up, puts enough card around each hole, finds out how far limbs can swing and where the sticks go, and makes a page that performs the play and prints the puppets. Don't try to work out holes or sticks yourself.

## Steps

1. Write the recipe to a file such as \`show.json\`, following the guide below.
2. Run \`node <shadowpin folder>/bin/shadowpin.mjs make show.json --picture\`. The shadowpin folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With \`--picture\` it also saves a PNG with all puppets and three moments of the play. Look at it if you can. Is every outline easy to recognize? Fix what isn't.
5. Give the user the HTML page. Tell them to print it at 100%, and that the first page explains everything. Children need a grown-up for the craft knife, and the lamp should be an LED lamp, never a candle.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>shadowpin: shadow puppet shows from any AI</title>
<meta property="og:title" content="Grab a shadow and make it dance">
<meta property="og:description" content="Then print the puppets, with every joint in the right place. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/shadowpin/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("shadowpin.html" + location.hash)</script>
<a href="shadowpin.html">Open shadowpin</a>
</html>
`;
const files = { "shadowpin.html": html, "index.html": front, "skills/shadowpin/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;
