import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";

const root = join(import.meta.dir, "..");
const prototypesDir = join(root, "prototypes");
const tokenFile = join(prototypesDir, "_tokens.css");
const tokenPrefix = "--sa-";

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(path));
    else if (entry.isFile() && /\.(?:css|html)$/i.test(entry.name)) files.push(path);
  }

  return files;
}

function customPropertiesDefined(css: string): Set<string> {
  return new Set(
    Array.from(css.matchAll(/(^|[;{\s])(--sa-[\w-]+)\s*:/gm), (match) => match[2]),
  );
}

function customPropertiesUsed(source: string): Set<string> {
  return new Set(
    Array.from(source.matchAll(/var\(\s*(--sa-[\w-]+)/g), (match) => match[1]),
  );
}

async function resolveCssWithImports(filePath: string, visited = new Set<string>()): Promise<string> {
  if (visited.has(filePath)) return "";
  visited.add(filePath);

  const file = Bun.file(filePath);
  if (!await file.exists()) return "";

  const content = await file.text();
  const dir = join(filePath, "..");

  const importRegex = /@import\s+["']([^"']+)["']\s*;/g;
  let resolved = content;
  let match: RegExpExecArray | null;

  while ((match = importRegex.exec(content)) !== null) {
    const importRelPath = match[1];
    const targetPath = join(dir, importRelPath);
    const importedCss = await resolveCssWithImports(targetPath, visited);
    resolved = resolved.replace(match[0], importedCss);
  }

  return resolved;
}

describe("prototype design-token contract", () => {
  test("every --sa-* token consumed by a prototype is defined by _tokens.css", async () => {
    const fullTokensCss = await resolveCssWithImports(tokenFile);
    const sharedDefinitions = customPropertiesDefined(fullTokensCss);
    const missing: string[] = [];

    for (const file of await filesUnder(prototypesDir)) {
      const source = await Bun.file(file).text();
      // A component may define private, scoped custom properties in its own
      // <style> block (for example --sa-hf-*). Shared tokens must still come
      // from _tokens.css, while local component variables remain valid here.
      const available = new Set([...sharedDefinitions, ...customPropertiesDefined(source)]);
      const undefinedInFile = [...customPropertiesUsed(source)]
        .filter((token) => token.startsWith(tokenPrefix) && !available.has(token));

      for (const token of undefinedInFile) {
        missing.push(`${token} (used by ${relative(root, file)})`);
      }
    }

    expect(missing, `Undefined prototype design tokens:\n${missing.join("\n")}`).toEqual([]);
  });
});
