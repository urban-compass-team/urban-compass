/**
 * Regenerate the requirements catalog: `npm run requirements:build`.
 * Reads Json_Wadi_Hanifa/, Urban_Code/ and RCRC_Design_Guidelines/ at the
 * repository root and writes web/src/data/requirements/{catalog,set-ids}.json.
 * Run it after adding or changing a *_requirements.json file; CI fails if the
 * committed catalog is out of date.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRequirementsCatalog, REQUIREMENT_SOURCE_FOLDERS } from "../src/lib/requirements/buildCatalog.ts";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(web, "..");
const out = path.join(web, "src/data/requirements");

const sources = REQUIREMENT_SOURCE_FOLDERS.flatMap((folder) =>
  readdirSync(path.join(repoRoot, folder))
    .filter((file) => file.endsWith("_requirements.json"))
    .sort()
    .map((file) => ({ folder, file, json: JSON.parse(readFileSync(path.join(repoRoot, folder, file), "utf8")) as unknown })));

const idsFile = path.join(out, "set-ids.json");
const knownIds = existsSync(idsFile) ? JSON.parse(readFileSync(idsFile, "utf8")) as Record<string, string> : {};
const { catalog, ids } = buildRequirementsCatalog(sources, knownIds);

const sortedIds = Object.fromEntries(Object.entries(ids).sort(([, a], [, b]) => a.localeCompare(b)));
writeFileSync(idsFile, `${JSON.stringify(sortedIds, null, 2)}\n`);
writeFileSync(path.join(out, "catalog.json"), `${JSON.stringify(catalog)}\n`);
const records = catalog.sets.reduce((sum, set) => sum + set.requirements.length, 0);
console.log(`Requirements catalog: ${catalog.sets.length} sets, ${records} requirements.`);
