import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { checkProductionEnv } from "./check-production-env.js";

const valid = {
  VITE_API_URL: "https://sidequest-fixture.onrender.com",
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
};
test("[SQ-CFG-001] production accepts live HTTPS configuration", () =>
  assert.doesNotThrow(() => checkProductionEnv(valid)));
test("[SQ-CFG-002] production rejects localhost, placeholders, and private keys", () => {
  for (const change of [
    { VITE_API_URL: "http://127.0.0.1:3001" },
    { VITE_API_URL: "https://YOUR_SERVICE.onrender.com" },
    { VITE_SUPABASE_URL: "" },
    { VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_fixture" },
    { VITE_API_URL: "https://user:password@example.com" },
  ])
    assert.throws(() => checkProductionEnv({ ...valid, ...change }));
});
test("[SQ-CFG-003] the production CLI check fails instead of silently building a localhost release", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/check-production-env.js"],
    {
      cwd: new URL("../", import.meta.url),
      encoding: "utf8",
      env: { ...process.env, ...valid, VITE_API_URL: "http://localhost:3001" },
    },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /VITE_API_URL/);
  assert.doesNotMatch(result.stderr, /sb_secret|password/);
});
