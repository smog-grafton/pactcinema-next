// The admin uses the same video player and uploader as the site. They are written once, here, and
// copied to the backend: run `npm run share` after changing one of them.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = resolve(here, process.env.BACKEND_PATH ?? "../pactcinema-back", "public");
const note = "/* Made from pactcinema-next. Change it there, then run `npm run share`. */\n";

for (const [from, to] of [["player/player.ts", "pact-player.js"], ["upload.ts", "pact-upload.js"]]) {
  const source = readFileSync(resolve(here, "src/app/lib", from), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 } });
  writeFileSync(resolve(backend, "js", to), note + outputText);
}
writeFileSync(resolve(backend, "css/pact-player.css"), note + readFileSync(resolve(here, "src/app/lib/player/player.css"), "utf8"));
console.log(`Player and uploader copied to ${backend}`);
