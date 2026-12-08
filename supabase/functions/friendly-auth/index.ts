import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const encoder = new TextEncoder();
const iterations = 310000;

function b64(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromB64(value: string) {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}
async function hashPin(pin: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return `pbkdf2_sha256$${iterations}$${b64(salt)}$${b64(new Uint8Array(bits))}`;
}
async function verifyPin(pin: string, stored: string) {
  const [scheme, rounds, saltText, hashText] = stored.split("$");
  if (scheme !== "pbkdf2_sha256" || Number(rounds) !== iterations || !saltText || !hashText) return false;
  const candidate = fromB64((await hashPin(pin, fromB64(saltText))).split("$")[3]);
  const expected = fromB64(hashText);
  if (candidate.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) diff |= candidate[i] ^ expected[i];
  return diff === 0;
}
const usernameOk = (u: string) => /^[a-z0-9_]{3,24}$/.test(u);
const emailFor = (u: string) => `${u}@users.friendly.invalid`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !serviceKey || !anonKey) return json({ error: "Authentication service is not configured." }, 500);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    const body = await req.json();
    const action = String(body.action || "");
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const pin = String(body.pin || "");

    if (!usernameOk(username)) return json({ error: "Username must be 3–24 characters using letters, numbers, or underscore." }, 400);

    if (action === "signup") {
      if (password.length < 8 || password.length > 72) return json({ error: "Password must be at least 8 characters." }, 400);
      if (!/^\d{6}$/.test(pin) || /^(\d)\1{5}$/.test(pin) || pin === "123456") return json({ error: "Choose a different 6-digit security PIN." }, 400);
      const displayName = String(body.displayName || username).trim().slice(0, 40) || username;

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: emailFor(username),
        password,
        email_confirm: true,
        user_metadata: { username, display_name: displayName }
      });
      if (createError || !created.user) {
        const msg = createError?.message || "";
        return json({ error: msg.toLowerCase().includes("already") ? "That username is already taken." : "Could not create this account. Check your details and try again." }, 400);
      }

      const userId = created.user.id;
      const [profileResult, securityResult] = await Promise.all([
        admin.from("profiles").insert({ id: userId, username, bio: "" }),
        hashPin(pin).then(pin_hash => admin.from("user_security").insert({ user_id: userId, pin_hash, failed_attempts: 0 }))
      ]);
      if (profileResult.error || securityResult.error) {
        await admin.auth.admin.deleteUser(userId);
        return json({ error: "Account setup could not be completed. Please try again." }, 500);
      }

      const { data: signed, error: signError } = await authClient.auth.signInWithPassword({ email: emailFor(username), password });
      if (signError || !signed.session) {
        await admin.auth.admin.deleteUser(userId);
        return json({ error: "Account created but sign-in failed. Please try logging in." }, 500);
      }
      return json({ session: signed.session, user: { id: userId, username, displayName } });
    }

    if (action === "login") {
      if (password.length < 1 || password.length > 72 || !/^\d{6}$/.test(pin)) return json({ error: "Invalid username, password, or PIN." }, 400);
      const { data: profile } = await admin.from("profiles").select("id, username").eq("username", username).maybeSingle();
      if (!profile) return json({ error: "Invalid username, password, or PIN." }, 401);

      const { data: security } = await admin.from("user_security")
        .select("pin_hash, failed_attempts, locked_until").eq("user_id", profile.id).maybeSingle();
      if (!security?.pin_hash) return json({ error: "Security setup is incomplete. Contact support." }, 403);
      if (security.locked_until && new Date(security.locked_until).getTime() > Date.now()) {
        return json({ error: "Too many attempts. Please wait 15 minutes and try again." }, 429);
      }

      const fail = async () => {
        const attempts = Number(security.failed_attempts || 0) + 1;
        await admin.from("user_security").update({
          failed_attempts: attempts,
          locked_until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
          updated_at: new Date().toISOString()
        }).eq("user_id", profile.id);
        return json({ error: "Invalid username, password, or PIN." }, 401);
      };

      const { data: signed, error: signError } = await authClient.auth.signInWithPassword({ email: emailFor(username), password });
      if (signError || !signed.session) return await fail();

      if (!(await verifyPin(pin, security.pin_hash))) {
        await authClient.auth.signOut();
        return await fail();
      }

      await admin.from("user_security").update({
        failed_attempts: 0, locked_until: null, updated_at: new Date().toISOString()
      }).eq("user_id", profile.id);
      return json({ session: signed.session, user: { id: profile.id, username: profile.username } });
    }

    return json({ error: "Unknown action." }, 400);
  } catch {
    return json({ error: "Something went wrong. Please try again." }, 400);
  }
});