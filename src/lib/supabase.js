import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../config.js";

// Use Supabase's browser UMD build instead of runtime ESM imports from third-party CDNs.
// This avoids dynamic-import resolution failures in restrictive Android WebViews.
export async function getSupabase() {
  if (!SUPABASE_URL.startsWith("https://") || SUPABASE_URL.includes("YOUR_PROJECT_REF") ||
      !SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY.includes("YOUR_SUPABASE")) {
    throw new Error("Add your Supabase project URL and publishable key in src/config.js.");
  }
  const sdk = window.supabase;
  if (!sdk || typeof sdk.createClient !== "function") {
    throw new Error("Supabase browser library did not load. Check internet access to cdn.jsdelivr.net and reload Friendly.");
  }
  return sdk.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
}
