import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = "android/app/src/main";
const manifest = readFileSync(join(root, "AndroidManifest.xml"), "utf8");
const activity = readFileSync(join(root, "java/org/sakina/app/MainActivity.kt"), "utf8");
const assetsRoot = join(root, "assets");

assert.match(manifest, /usesCleartextTraffic="false"/, "cleartext traffic must remain disabled");
assert.match(manifest, /android.permission.INTERNET/, "network permission is required");
assert.doesNotMatch(manifest, /READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE/);
assert.match(activity, /WebViewAssetLoader\.Builder\(\)/, "must use AndroidX WebViewAssetLoader");
assert.match(activity, /appassets\.androidplatform\.net/, "must use the HTTPS app asset origin");
assert.doesNotMatch(activity, /file:\/\//, "file:// origins are forbidden");
assert.match(activity, /allowFileAccess = false/);
assert.match(activity, /allowContentAccess = false/);
assert.match(activity, /MIXED_CONTENT_NEVER_ALLOW/);
assert.doesNotMatch(activity, /addJavascriptInterface\s*\(/, "no JavaScript bridge is permitted");
assert.match(activity, /isClientRoute\(uri\.path\.orEmpty\(\)\)/);
assert.match(activity, /reserved\.none/, "server/API-looking routes must not use SPA fallback");
assert.match(activity, /return notFound\(\)/, "missing non-route resources must fail closed");
assert.match(activity, /TRUSTED_REMOTE_RESOURCE_HOSTS/, "remote resources must use an explicit host allowlist");
assert.match(activity, /uri\.host in TRUSTED_REMOTE_RESOURCE_HOSTS/, "only allowlisted HTTPS hosts may load remotely");
assert.match(activity, /!request\.isForMainFrame/, "remote hosts must never become top-level documents");
assert.match(activity, /request\.method == "GET"/, "remote resource requests must be read-only GETs");
for (const host of ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.mp3quran.net"]) {
  assert.ok(activity.includes(`"${host}"`), `required remote resource host is missing: ${host}`);
}
assert.doesNotMatch(activity, /return if \(uri\.scheme == "http"\) notFound\(\) else null/);

if (!existsSync(join(assetsRoot, "_shell.html"))) {
  throw new Error("Packaged SPA shell is missing; build and copy .output/public before Gradle.");
}
const shell = readFileSync(join(assetsRoot, "_shell.html"), "utf8");
assert.match(shell, /<html lang="ar" dir="rtl"/, "packaged shell must preserve Arabic RTL");
assert.ok(existsSync(join(assetsRoot, "manifest.webmanifest")), "web manifest must be packaged");

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
const packagedFiles = walk(assetsRoot);
assert.ok(packagedFiles.some((path) => path.endsWith(".css")), "CSS bundle must be packaged");
assert.ok(packagedFiles.some((path) => path.endsWith(".js")), "JavaScript bundles must be packaged");
console.log(`Android container contract passed: ${packagedFiles.length} packaged files, Arabic RTL shell, secure WebView flags, route-only fallback.`);
