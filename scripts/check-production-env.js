import { loadEnv } from "vite";

export function checkProductionEnv(env) {
  for (const key of ["VITE_API_URL", "VITE_SUPABASE_URL"]) {
    let url;
    try {
      url = new URL(env[key]);
    } catch {
      throw new Error(`Set ${key} to its live HTTPS URL.`);
    }
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      /YOUR_|REPLACE/i.test(env[key])
    )
      throw new Error(
        `${key} must be a live HTTPS URL without credentials, query, or hash.`,
      );
  }
  if (!env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_"))
    throw new Error(
      "Set VITE_SUPABASE_PUBLISHABLE_KEY to the public publishable key, never a secret key.",
    );
}

if (
  process.argv[1] &&
  import.meta.url === new URL(process.argv[1], "file:").href
) {
  try {
    checkProductionEnv({
      ...loadEnv("production", process.cwd(), "VITE_"),
      ...process.env,
    });
    console.log("Production frontend configuration is valid.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
