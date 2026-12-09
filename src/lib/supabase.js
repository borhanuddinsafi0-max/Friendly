import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../config.js";

let clientModulePromise;

async function loadSupabaseModule() {
  if (!clientModulePromise) {
    clientModulePromise = (async () => {
      const sources = [
        "https://esm.sh/@supabase/supabase-js@2.89.0",
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm"
      ];
      const failures = [];
      for (const source of sources) {
        try {
          const module = await Promise.race([
            import(source),
            new Promise((_, reject) => setTimeout(() => reject(new Error("CDN request timed out")), 12000))
          ]);
          const createClient = module.createClient || module.default?.createClient;
          if (typeof createClient !== "function") throw new Error("Supabase client export is missing");
          return createClient;
        } catch (error) {
          failures.push(`${new URL(source).hostname}: ${error?.message || error}`);
        }
      }
      clientModulePromise = null;
      throw new Error(`Could not load the Supabase library. ${failures.join(" | ")}. Check your internet connection and try again.`);
    })();
  }
  return clientModulePromise;
}

export async function getSupabase() {
  if (!SUPABASE_URL.startsWith("https://") || SUPABASE_URL.includes("YOUR_PROJECT_REF") ||
      !SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY.includes("YOUR_SUPABASE")) {
    throw new Error("Add your Supabase project URL and publishable key in src/config.js.");
  }
  const createClient = await loadSupabaseModule();
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
}
