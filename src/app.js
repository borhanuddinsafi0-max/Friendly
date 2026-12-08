import { getSupabase } from "./lib/supabase.js";
import { createFeedModule } from "./modules/feed.js";
import { createFollowModule } from "./modules/follows.js";

const root = document.querySelector("#app");
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const notice = (message, isError = false) => {
  const node = document.querySelector("#notice");
  if (node) { node.textContent = message; node.dataset.error = String(isError); }
};

function renderSetup(error) {
  root.innerHTML = `<main class="center"><section class="panel setup"><div class="brand-mark">f</div><p class="eyebrow">DEVELOPER BY BORHAN</p><h1>Friendly</h1><p class="muted">Your social space is almost ready.</p><div class="notice error">${escapeHtml(error.message)}</div><p class="small muted">Open <code>src/config.js</code> in your GitHub repository and add the Supabase project URL and publishable key. Never use a secret or service-role key in browser code.</p></section></main>`;
}

function renderAuth(supabase) {
  root.innerHTML = `<main class="center"><section class="panel auth-panel"><div class="brand-mark">f</div><p class="eyebrow">DEVELOPER BY BORHAN</p><h1>Welcome to Friendly</h1><p class="muted">Sign in to continue to your community.</p><form id="auth-form"><label>Email<input name="email" type="email" autocomplete="username" required maxlength="254"></label><label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8"></label><button class="primary" type="submit">Sign in</button></form><p id="notice" class="notice" role="status"></p><p class="small muted">Account creation and username + PIN sign-in will be enabled after the secure authentication service is configured. This screen does not pretend those features are ready.</p></section></main>`;
  document.querySelector("#auth-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector("button");
    button.disabled = true; notice("Signing in…");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email")).trim(), password: String(form.get("password"))
      });
      if (error) throw error;
    } catch (error) { notice(error.message, true); }
    finally { button.disabled = false; }
  });
}

function renderHome(supabase, feed) {
  root.innerHTML = `<div class="shell"><header class="topbar"><a class="wordmark" href="/">Friendly<span>.</span></a><span class="eyebrow">DEVELOPER BY BORHAN</span><button id="signout" class="quiet">Sign out</button></header><main class="content"><section class="composer panel"><h2>Share a moment</h2><form id="post-form"><textarea name="caption" maxlength="1200" rows="3" placeholder="What would you like to share?"></textarea><input name="imageUrl" type="url" placeholder="Photo URL (HTTPS, optional)"><button class="primary" type="submit">Publish post</button></form><p id="notice" class="notice" role="status"></p></section><section class="feed-head"><div><p class="eyebrow">COMMUNITY</p><h2>Your feed</h2></div><button id="refresh" class="quiet">Refresh</button></section><section id="feed" class="feed"><p class="muted">Loading posts…</p></section></main></div>`;
  document.querySelector("#signout").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut(); if (error) notice(error.message, true);
  });
  document.querySelector("#refresh").addEventListener("click", () => loadPosts(feed));
  document.querySelector("#post-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector("button");
    button.disabled = true;
    try {
      await feed.createPost({ caption: form.get("caption"), imageUrl: form.get("imageUrl") });
      event.currentTarget.reset(); notice("Post published."); await loadPosts(feed);
    } catch (error) { notice(error.message, true); }
    finally { button.disabled = false; }
  });
  loadPosts(feed);
}

async function loadPosts(feed) {
  const target = document.querySelector("#feed");
  if (!target) return;
  target.innerHTML = '<p class="muted">Loading posts…</p>';
  try {
    const posts = await feed.listPosts();
    target.innerHTML = posts.length ? posts.map(post => `<article class="post panel"><div class="post-author"><div class="avatar">${escapeHtml((post.profiles?.username || "F").slice(0,1).toUpperCase())}</div><div><strong>${escapeHtml(post.profiles?.username || "Friendly member")}</strong><p class="small muted">${new Date(post.created_at).toLocaleString()}</p></div></div>${post.caption ? `<p class="post-caption">${escapeHtml(post.caption)}</p>` : ""}${post.image_url ? `<img class="post-image" src="${escapeHtml(post.image_url)}" alt="Post photo" loading="lazy" referrerpolicy="no-referrer">` : ""}<div class="post-actions"><button class="quiet" data-like="${post.id}">Like</button></div></article>`).join("") : '<div class="panel empty"><h3>No public posts yet</h3><p class="muted">Be the first to share a moment.</p></div>';
    target.querySelectorAll("[data-like]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      try { await feed.toggleLike(button.dataset.like); button.textContent = "Liked"; }
      catch (error) { notice(error.message, true); }
      finally { button.disabled = false; }
    }));
  } catch (error) { target.innerHTML = `<div class="panel notice error">${escapeHtml(error.message)}</div>`; }
}

async function start() {
  let supabase;
  try { supabase = getSupabase(); }
  catch (error) { renderSetup(error); return; }
  const feed = createFeedModule(supabase);
  createFollowModule(supabase); // Follow actions are exposed as a separate module for profile screens.
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) { renderSetup(error); return; }
  if (session) renderHome(supabase, feed); else renderAuth(supabase);
  supabase.auth.onAuthStateChange((_event, nextSession) => {
    if (nextSession) renderHome(supabase, feed); else renderAuth(supabase);
  });
}
start().catch(error => renderSetup(error));