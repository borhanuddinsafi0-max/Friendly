import { getSupabase } from "./lib/supabase.js";
import { createFeedModule } from "./modules/feed.js";
import { createFollowModule } from "./modules/follows.js";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const root = document.querySelector("#app");
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const notice = (message, isError = false) => {
  const node = document.querySelector("#notice");
  if (node) { node.textContent = message; node.dataset.error = String(isError); }
};
const initials = value => escapeHtml(String(value || "F").slice(0, 1).toUpperCase());

function authScreen() {
  root.innerHTML = `
  <main class="auth-wrap">
    <section class="auth-art">
      <div class="brand-symbol">f<span>✦</span></div>
      <p class="eyebrow">DEVELOPER BY BORHAN</p>
      <h1>Friendly</h1><p class="tagline">Connect · Chat · Share</p>
      <div class="orb orb-one"></div><div class="orb orb-two"></div>
      <div class="art-bottom"><span>♡</span><b>Be Happy<br>Be Friendly</b><small>A little place for your people.</small></div>
      <div class="art-credit">✦ Developer By Borhan</div>
    </section>
    <section class="auth-card">
      <div class="mobile-brand"><div class="mini-logo">f</div><div><b>Friendly</b><small>Connect · Chat · Share</small></div></div>
      <div class="auth-heading"><span class="sparkle">✦</span><p class="eyebrow">YOUR WORLD, YOUR PEOPLE</p><h2 id="auth-title">Welcome back!</h2><p id="auth-subtitle">Log in and pick up where you left off.</p></div>
      <div class="auth-tabs"><button class="tab active" data-mode="login">Log In</button><button class="tab" data-mode="signup">Create Account</button></div>
      <form id="auth-form" class="auth-form">
        <label class="field"><span>Username</span><div class="input-wrap"><span>＠</span><input name="username" autocomplete="username" placeholder="Your username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" /></div></label>
        <label class="field"><span>Password</span><div class="input-wrap"><span>♙</span><input name="password" type="password" autocomplete="current-password" placeholder="Enter password" required minlength="8" maxlength="72"/><button class="show-pass" type="button" data-toggle="password" aria-label="Show password">◉</button></div></label>
        <label class="field signup-only" hidden><span>Confirm Password</span><div class="input-wrap"><span>♙</span><input name="confirmPassword" type="password" autocomplete="new-password" placeholder="Re-enter password" minlength="8" maxlength="72"/></div></label>
        <label class="field"><span>6-digit Security PIN</span><div class="input-wrap"><span>⬡</span><input name="pin" inputmode="numeric" autocomplete="off" placeholder="Enter your private PIN" required pattern="[0-9]{6}" minlength="6" maxlength="6"/></div><small class="field-hint">Your extra key. Required on every new device.</small></label>
        <label class="field signup-only" hidden><span>Confirm PIN</span><div class="input-wrap"><span>⬡</span><input name="confirmPin" inputmode="numeric" autocomplete="off" placeholder="Re-enter 6-digit PIN" pattern="[0-9]{6}" minlength="6" maxlength="6"/></div></label>
        <label class="field signup-only" hidden><span>Display Name <i>Optional</i></span><div class="input-wrap"><span>☺</span><input name="displayName" maxlength="40" placeholder="How people see you"/></div></label>
        <div class="form-meta"><label class="remember"><input type="checkbox" name="remember" checked/><span>Keep me signed in</span></label><button class="text-link" type="button" id="help-link">Need help?</button></div>
        <button class="primary-btn" type="submit"><span id="submit-label">Log In</span><b>→</b></button>
        <p id="notice" class="notice" role="status"></p>
      </form>
      <div class="auth-footer"><span>Made for good moments</span><span>♥</span></div>
    </section>
  </main>`;

  let mode = "login";
  const form = document.querySelector("#auth-form");
  const setMode = next => {
    mode = next;
    document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
    document.querySelectorAll(".signup-only").forEach(el => { el.hidden = mode !== "signup"; el.querySelectorAll("input").forEach(input => input.required = mode === "signup" && input.name !== "displayName"); });
    document.querySelector("#auth-title").textContent = mode === "signup" ? "Create your account" : "Welcome back!";
    document.querySelector("#auth-subtitle").textContent = mode === "signup" ? "Your Friendly journey starts here." : "Log in and pick up where you left off.";
    document.querySelector("#submit-label").textContent = mode === "signup" ? "Create Account" : "Log In";
    form.elements.password.autocomplete = mode === "signup" ? "new-password" : "current-password";
    notice("");
  };
  document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
  document.querySelectorAll("[data-toggle]").forEach(b => b.addEventListener("click", () => {
    const input = form.elements[b.dataset.toggle]; input.type = input.type === "password" ? "text" : "password";
  }));
  document.querySelector("#help-link").addEventListener("click", () => notice("For account recovery, contact Friendly support. Secure recovery options are being prepared."));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(form);
    const username = String(data.get("username") || "").trim().toLowerCase();
    const password = String(data.get("password") || "");
    const pin = String(data.get("pin") || "");
    if (mode === "signup" && password !== data.get("confirmPassword")) return notice("Passwords do not match.", true);
    if (mode === "signup" && pin !== data.get("confirmPin")) return notice("Security PINs do not match.", true);
    const button = form.querySelector(".primary-btn"); button.disabled = true; notice(mode === "signup" ? "Creating your secure account…" : "Verifying your account…");
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/friendly-auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ action: mode, username, password, pin, displayName: data.get("displayName") })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not complete sign-in.");
      const { error } = await window.friendlySupabase.auth.setSession({
        access_token: result.session.access_token, refresh_token: result.session.refresh_token
      });
      if (error) throw error;
    } catch (error) { notice(error.message || "Something went wrong.", true); }
    finally { button.disabled = false; }
  });
}

function homeScreen(supabase, feed, follows) {
  root.innerHTML = `
  <div class="app-shell">
    <header class="app-top"><a class="wordmark" href="/">friendly<span>✦</span></a><div class="top-actions"><button class="round-action" id="search-btn" aria-label="Search">⌕</button><button class="round-action notification" aria-label="Notifications">♡<i></i></button><button class="user-chip" id="profile-chip"><span class="avatar">B</span><b>My space</b></button></div></header>
    <main class="home-layout">
      <aside class="side-panel"><div class="side-welcome"><div class="side-avatar">f</div><h3>Hello, Friend!</h3><p>Your little corner of the world.</p></div><nav class="side-nav"><button class="selected">⌂ <span>Home</span></button><button data-soon="Chat">▣ <span>Chat</span></button><button data-soon="Stories">◉ <span>Stories</span></button><button data-soon="Games">♧ <span>Games</span></button><button data-soon="Profile">♙ <span>Profile</span></button></nav><button id="signout" class="logout-btn">↪ Sign out</button></aside>
      <section class="feed-column">
        <div class="welcome-banner"><div><p class="eyebrow">A FRESH LITTLE START</p><h1>Good things happen<br>when we connect <span>♡</span></h1><p>Share a moment with your Friendly community.</p></div><div class="banner-heart">♡</div></div>
        <section id="people-panel" class="people-panel panel" hidden>
          <div class="people-heading"><div><p class="eyebrow">MEET YOUR COMMUNITY</p><h2>Find Friendly people</h2></div><button class="soft-btn" id="close-people" type="button">Close</button></div>
          <form id="people-search" class="people-search"><input name="query" minlength="2" maxlength="24" placeholder="Search by username…" autocomplete="off" required><button class="primary-btn compact" type="submit">Search</button></form>
          <div id="people-results" class="people-results"><p class="people-empty">Search for a username to discover people.</p></div>
        </section>
        <section class="composer panel"><div class="composer-top"><div class="avatar">B</div><div><b>Share a moment</b><small>Something lovely to share?</small></div></div><form id="post-form"><textarea name="caption" maxlength="1200" rows="2" placeholder="What's happening in your world?"></textarea><div class="composer-bottom"><input name="imageUrl" type="url" placeholder="Add one HTTPS photo link (optional)"/><button class="primary-btn compact" type="submit">Share ♡</button></div></form><p id="home-notice" class="notice"></p></section>
        <div class="feed-heading"><div><p class="eyebrow">YOUR COMMUNITY</p><h2>Latest moments</h2></div><button class="soft-btn" id="refresh">↻ Refresh</button></div>
        <section id="feed" class="feed"><div class="loading-card panel">Loading your feed…</div></section>
      </section>
      <aside class="right-panel"><div class="mini-card"><p class="eyebrow">A LITTLE REMINDER</p><h3>Be kind.<br>Stay Friendly. <span>✿</span></h3><p>Every connection starts with a hello.</p></div><div class="mini-card feature-card"><p class="eyebrow">FRIENDLY PROMISE</p><h3>Your space,<br>your people.</h3><p>More ways to connect are being built step by step.</p></div><div class="side-credit">Developer By Borhan</div></aside>
    </main>
    <nav class="bottom-nav"><button class="active">⌂<small>Home</small></button><button data-soon="Chat">▣<small>Chat</small></button><button data-soon="Create">＋<small>Create</small></button><button data-soon="Games">♧<small>Games</small></button><button data-soon="Profile">♙<small>Profile</small></button></nav>
  </div>`;
  document.querySelector("#signout").addEventListener("click", async () => { const { error } = await supabase.auth.signOut(); if (error) showHomeNotice(error.message, true); });
  document.querySelector("#refresh").addEventListener("click", () => loadPosts(feed));
  document.querySelectorAll("[data-soon]").forEach(button => button.addEventListener("click", () => showHomeNotice(`${button.dataset.soon} module is not live yet. It will be added in its own tested step.`)));
  document.querySelector("#profile-chip").addEventListener("click", () => showHomeNotice("Profile module is next in the build plan."));
  const peoplePanel = document.querySelector("#people-panel");
  document.querySelector("#search-btn").addEventListener("click", () => {
    peoplePanel.hidden = !peoplePanel.hidden;
    if (!peoplePanel.hidden) document.querySelector('#people-search input').focus();
  });
  document.querySelector("#close-people").addEventListener("click", () => { peoplePanel.hidden = true; });
  document.querySelector("#people-search").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget, query = form.elements.query.value.trim();
    const button = form.querySelector("button");
    const results = document.querySelector("#people-results");
    button.disabled = true; results.innerHTML = '<p class="people-empty">Searching…</p>';
    try {
      const members = await follows.searchMembers(query);
      results.innerHTML = members.length ? members.map(member => `<article class="person-row">
        <div class="person-avatar">${initials(member.username)}</div>
        <div class="person-info"><b>@${escapeHtml(member.username)}</b><small>${escapeHtml(member.bio || "A Friendly community member")}</small></div>
        <button class="follow-btn ${member.is_following ? "following" : ""}" data-follow-id="${member.id}" data-following="${member.is_following}">${member.is_following ? "Following" : "Follow"}</button>
      </article>`).join("") : '<p class="people-empty">No members found. Try another username.</p>';
      results.querySelectorAll("[data-follow-id]").forEach(followButton => followButton.addEventListener("click", async () => {
        followButton.disabled = true;
        try {
          if (followButton.dataset.following === "true") {
            await follows.unfollow(followButton.dataset.followId);
            followButton.dataset.following = "false"; followButton.textContent = "Follow"; followButton.classList.remove("following");
          } else {
            await follows.follow(followButton.dataset.followId);
            followButton.dataset.following = "true"; followButton.textContent = "Following"; followButton.classList.add("following");
          }
        } catch (error) { showHomeNotice(error.message, true); }
        finally { followButton.disabled = false; }
      }));
    } catch (error) { results.innerHTML = `<p class="people-empty error">${escapeHtml(error.message)}</p>`; }
    finally { button.disabled = false; }
  });
  document.querySelector("#post-form").addEventListener("submit", async event => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const button = event.currentTarget.querySelector("button");
    button.disabled = true;
    try { await feed.createPost({ caption: form.get("caption"), imageUrl: form.get("imageUrl") }); event.currentTarget.reset(); showHomeNotice("Your post is live! ♡"); await loadPosts(feed); }
    catch (error) { showHomeNotice(error.message, true); } finally { button.disabled = false; }
  });
  loadPosts(feed);
}
function showHomeNotice(message, isError = false) {
  const node = document.querySelector("#home-notice"); if (node) { node.textContent = message; node.dataset.error = String(isError); }
}
async function loadPosts(feed) {
  const target = document.querySelector("#feed"); if (!target) return;
  target.innerHTML = '<div class="loading-card panel">Loading your feed…</div>';
  try {
    const posts = await feed.listPosts();
    target.innerHTML = posts.length ? posts.map(post => `<article class="post panel" data-post="${post.id}">
      <div class="post-author"><div class="avatar">${initials(post.profiles?.username)}</div><div><strong>${escapeHtml(post.profiles?.username || "Friendly member")}</strong><small>${new Date(post.created_at).toLocaleString()}</small></div><button class="more-btn" aria-label="More">•••</button></div>
      ${post.caption ? `<p class="post-caption">${escapeHtml(post.caption)}</p>` : ""}
      ${post.image_url ? `<img class="post-image" src="${escapeHtml(post.image_url)}" alt="Community post" loading="lazy" referrerpolicy="no-referrer">` : ""}
      <div class="post-actions"><button class="like-btn ${post.liked_by_me ? "liked" : ""}" data-like="${post.id}">${post.liked_by_me ? "♥" : "♡"} <span>${post.liked_by_me ? "Liked" : "Like"}</span></button><span class="post-counts">${post.like_count} likes · ${post.comment_count} comments</span></div>
      <section class="comments-area"><div class="comment-list" id="comments-${post.id}"><small>Loading comments…</small></div>
      <form class="comment-form" data-comment-form="${post.id}"><input name="body" maxlength="800" required placeholder="Write a kind comment…"><button type="submit" aria-label="Send comment">➤</button></form></section>
    </article>`).join("") : '<div class="panel empty"><div class="empty-heart">♡</div><h3>Your feed is waiting for its first moment</h3><p>Share something lovely with the community.</p></div>';

    target.querySelectorAll("[data-like]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      try { await feed.toggleLike(button.dataset.like); await loadPosts(feed); }
      catch (error) { showHomeNotice(error.message, true); button.disabled = false; }
    }));
    target.querySelectorAll("[data-comment-form]").forEach(form => form.addEventListener("submit", async event => {
      event.preventDefault();
      const input = form.elements.body, button = form.querySelector("button");
      button.disabled = true;
      try { await feed.addComment(form.dataset.commentForm, input.value); input.value = ""; await loadPosts(feed); }
      catch (error) { showHomeNotice(error.message, true); }
      finally { button.disabled = false; }
    }));
    for (const post of posts) {
      const list = document.querySelector(`#comments-${post.id}`);
      if (!list) continue;
      try {
        const comments = await feed.listComments(post.id, { limit: 5 });
        list.innerHTML = comments.length ? comments.map(comment => `<p class="comment-item"><b>${escapeHtml(comment.profile?.username || "Member")}</b> ${escapeHtml(comment.body)}</p>`).join("") : '<small class="no-comments">Be the first to leave a kind comment.</small>';
      } catch (error) { list.innerHTML = '<small class="no-comments">Comments could not be loaded.</small>'; }
    }
  } catch (error) { target.innerHTML = `<div class="panel notice error">${escapeHtml(error.message)}</div>`; }
}
async function start() {
  let supabase;
  try { supabase = getSupabase(); window.friendlySupabase = supabase; }
  catch (error) { root.innerHTML = `<main class="center"><section class="auth-card"><h2>Friendly setup needed</h2><p>${escapeHtml(error.message)}</p></section></main>`; return; }
  const feed = createFeedModule(supabase);
  const follows = createFollowModule(supabase);
  const render = async session => session ? homeScreen(supabase, feed, follows) : authScreen();
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) { authScreen(); notice(error.message, true); return; }
  await render(session);
  supabase.auth.onAuthStateChange((_event, nextSession) => { void render(nextSession); });
}
start().catch(error => { root.innerHTML = `<main class="center"><section class="auth-card"><h2>Friendly could not start</h2><p>${escapeHtml(error.message)}</p></section></main>`; });