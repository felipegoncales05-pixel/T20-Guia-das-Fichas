/* Compara o catálogo do diretório de trabalho com uma revisão do Git.
 * node scripts/audit-atlas-phase2.cjs [ref-da-base] */
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { js } = require("./build-site.cjs");

const root = path.resolve(__dirname, "..");
const catalogScripts = js.slice(0, js.indexOf("build-lab.js"));
const atlasScripts = ["atlas-themes.js", "atlas-art.js", "atlas.js"];
const targetUniverses = ["signalis", "uma-musume", "jojo-s-bizarre-adventure"];

function git(...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
}

function snapshot(read) {
  let drafts = 0;
  // O gerador inclui o UUID temporário nos rascunhos de builds automáticas.
  const crypto = { randomUUID: () => "00000000-0000-4000-8000-" + String(++drafts).padStart(12, "0") };
  const run = vm.createContext({ window: {}, document: { addEventListener() {} }, crypto });
  const source = createHash("sha256");
  for (const filename of catalogScripts) {
    const content = read(filename);
    source.update(filename + "\0" + content + "\0");
    vm.runInContext(content, run, { filename });
  }
  for (const filename of atlasScripts) vm.runInContext(read(filename), run, { filename });

  const { T20_DATA, T20_ALTERNATES, T20_GOKU_VARIANTS, T20_DOSSIER_VARIANTS, T20_FATE_VARIANTS, T20_ATLAS } = run.window;
  const characters = T20_DATA.characters;
  const items = T20_ATLAS.createIndex(characters);
  const groups = T20_ATLAS.groupIndex(items);
  const dossiers = characters.length;
  assert.equal(items.length, dossiers, "O índice deve conter todas as fichas exatamente uma vez");
  assert.equal(new Set(items.map(item => item.id)).size, dossiers, "O índice contém IDs repetidos");

  const variants = characters.reduce((total, { id }) => {
    let forms = T20_DOSSIER_VARIANTS[id] || T20_FATE_VARIANTS[id] || [];
    if (id === "diego") forms = Object.keys(T20_ALTERNATES.diego);
    if (id === "goku") forms = Object.keys(T20_GOKU_VARIANTS);
    return total + Math.max(0, forms.length - 1);
  }, 0);
  const records = { T20_DATA, T20_ALTERNATES, T20_GOKU_VARIANTS, T20_DOSSIER_VARIANTS, T20_FATE_VARIANTS };
  return {
    dossiers,
    universes: groups.length,
    variants,
    playableForms: dossiers + variants,
    targetUniverses: Object.fromEntries(targetUniverses.map(slug => [slug, groups.find(group => group.slug === slug)?.count || 0])),
    automaticDrafts: drafts,
    catalogScripts: catalogScripts.length,
    sourceSha256: source.digest("hex"),
    recordsSha256: createHash("sha256").update(JSON.stringify(records)).digest("hex")
  };
}

const baseRef = process.argv[2] || "60e85d1";
const baseCommit = git("rev-parse", "--verify", "--end-of-options", baseRef + "^{commit}").trim();
const baseline = snapshot(filename => git("show", baseCommit + ":" + filename));
const current = snapshot(filename => fs.readFileSync(path.join(root, filename), "utf8"));
assert.deepEqual(current, baseline, "O catálogo ou seus scripts divergem da revisão de base");
console.log(JSON.stringify({ baseCommit, ...current, integrity: "idêntica à base" }, null, 2));
