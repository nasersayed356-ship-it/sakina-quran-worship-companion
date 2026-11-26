import { readdir, readFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const root = resolve(".output/public");
const publicFiles = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(?:js|mjs|html|json|webmanifest)$/i.test(entry.name)) publicFiles.push(path);
  }
}
await walk(root);

if (!publicFiles.length) throw new Error("No public client assets were found.");

const forbiddenMarkers = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "supabaseAdmin",
  "client.server",
];
const findings = [];
for (const path of publicFiles) {
  const content = await readFile(path, "utf8");
  for (const marker of forbiddenMarkers) {
    if (content.includes(marker)) findings.push({ path, marker });
  }
  if (/sb_secret_[A-Za-z0-9_-]{20,}/.test(content)) {
    findings.push({ path, marker: "secret-looking sb_secret_ key literal" });
  }
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceRoleKey && content.includes(serviceRoleKey)) {
    findings.push({ path, marker: "configured service-role secret value" });
  }
}

const configuredBrowserKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
if (configuredBrowserKey.startsWith("sb_secret_")) {
  findings.push({ path: "build environment", marker: "VITE_SUPABASE_PUBLISHABLE_KEY must never be an sb_secret_ key" });
}

if (findings.length) {
  console.error("FAIL: server-only credentials or modules were detected in the public SPA output.");
  for (const finding of findings) console.error(JSON.stringify(finding));
  process.exit(1);
}

console.log(`PASS: scanned ${publicFiles.length} public HTML/JS/JSON assets.`);
console.log("PASS: no service-role key, admin client module, or secret-looking sb_secret_ value in public output.");
