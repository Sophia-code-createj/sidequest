import assert from "node:assert/strict";

const origin = "http://127.0.0.1:5008";
let entry;
for (const path of ["/", "/saved", "/my-profile", "/students/5"]) {
  const response = await fetch(`${origin}${path}`);
  assert.equal(response.status, 200, `${path} must return the React entry point`);
  assert.match(response.headers.get("content-type"), /text\/html/);
  const html = await response.text();
  assert.match(html, /id="root"/);
  if (entry) assert.equal(html, entry, `${path} must use the same SPA fallback`);
  else entry = html;
}
const script = entry.match(/<script[^>]+src="([^"]+)"/)?.[1];
assert.ok(script, "The entry point must include its built JavaScript");
const asset = await fetch(new URL(script, origin));
assert.equal(asset.status, 200);
assert.match(asset.headers.get("content-type"), /javascript/);
console.log("Firebase Hosting emulator: four SPA routes and the built JavaScript asset passed.");
