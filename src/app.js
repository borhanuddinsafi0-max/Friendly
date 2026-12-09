import { getSupabase } from "./lib/supabase.js";
import { icon, brandMark, navItem } from "./ui/components.js";
import { createFeedModule } from "./modules/feed.js";
import { createFollowModule } from "./modules/follows.js";
import { createProfileModule } from "./modules/profile.js";
import { createStoriesModule } from "./modules/stories.js";
import { createChatModule } from "./modules/chat.js";
import { createMediaModule } from "./modules/media.js";
import { createGamesModule } from "./modules/games.js";
import { createNotificationsModule } from "./modules/notifications.js";
import { createContentModule } from "./modules/content.js";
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
      ${brandMark("hero")}
      <p class="eyebrow">DEVELOPER BY BORHAN</p>
      <h1>Friendly</h1><p class="tagline">Connect · Chat · Share</p>
      <div class="orb orb-one"></div><div class="orb orb-two"></div>
      <div class="auth-feature-grid"><div><span>01</span><b>Social Feed</b><small>Moments from your people</small></div><div><span>02</span><b>Private & Group Chat</b><small>Conversations that matter</small></div><div><span>03</span><b>Stories & Profiles</b><small>Share your world</small></div><div><span>04</span><b>Games & Community</b><small>Make every hello fun</small></div></div><div class="art-bottom"><span>♡</span><b>Be Happy<br>Be Friendly</b><small>A little place for your people.</small></div>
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

function homeScreen(supabase, feed, follows, profiles, stories, chat, media, games, notifications, content) {
  root.innerHTML = `
  <div class="app-shell">
    <header class="app-top"><a class="wordmark" href="/">friendly<span>✦</span></a><div class="top-actions"><button class="round-action" id="search-btn" aria-label="Search">${icon("search")}</button><button class="round-action notification" id="notifications-btn" aria-label="Notifications">${icon("bell")}<i></i><span id="notification-count"></span></button><button class="user-chip" id="profile-chip"><span class="avatar">B</span><b>My space</b></button></div></header>
    <main class="home-layout">
      <aside class="side-panel"><div class="side-welcome"><div class="side-avatar">f</div><h3>Hello, Friend!</h3><p>Your little corner of the world.</p></div><nav class="side-nav" aria-label="Main navigation">${navItem("home","Home",true)}${navItem("discover","Discover")}${navItem("stories","Stories")}${navItem("chat","Messages")}${navItem("games","Games")}${navItem("profile","Profile")}</nav><button id="signout" class="logout-btn">${icon("logout")}<span>Sign out</span></button></aside>
      <section class="feed-column">
        <div class="welcome-banner"><div><p class="eyebrow">A FRESH LITTLE START</p><h1>Good things happen<br>when we connect <span>♡</span></h1><p>Share a moment with your Friendly community.</p></div><div class="banner-heart">♡</div></div>
        <section id="profile-panel" class="profile-panel panel" hidden><div class="people-heading"><div><p class="eyebrow">YOUR FRIENDLY SPACE</p><h2>My Profile</h2></div><button class="soft-btn" id="close-profile" type="button">Close</button></div><div id="profile-summary" class="profile-summary">Loading profile…</div><form id="profile-form" class="profile-form"><label>Bio <textarea name="bio" maxlength="160" rows="3" placeholder="A little about you…"></textarea></label><label>Avatar photo HTTPS link <input name="avatarUrl" type="url" placeholder="https://… (optional)"><input name="avatarFile" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload profile photo"></label><button class="primary-btn compact" type="submit">Save Profile</button></form><nav class="profile-tabs" aria-label="Profile content"><button type="button" class="active" data-profile-tab="posts">Posts</button><button type="button" data-profile-tab="stories">Stories</button><button type="button" data-profile-tab="saved">Saved</button></nav><div id="profile-content" class="profile-content"><p class="people-empty">Your posts will appear here.</p></div></section>
        <section id="stories-panel" class="stories-panel panel"><div class="people-heading"><div><p class="eyebrow">24-HOUR MOMENTS</p><h2>Friendly Stories</h2></div><button class="soft-btn" id="refresh-stories" type="button">↻</button></div><form id="story-form" class="story-form"><input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" required aria-label="Choose story photo"><input name="caption" maxlength="240" placeholder="Short caption (optional)"><button class="primary-btn compact" type="submit">Add Story</button></form><div id="stories-list" class="stories-list"><p class="people-empty">Loading stories…</p></div><div id="story-viewer" class="story-viewer" role="dialog" aria-modal="true" aria-label="Story viewer" hidden><button type="button" class="story-viewer-close" id="story-viewer-close" aria-label="Close story">×</button><div class="story-viewer-progress"></div><img id="story-viewer-image" alt="Story"><div class="story-viewer-caption"><b id="story-viewer-author"></b><p id="story-viewer-text"></p></div></div></section>
        <section id="people-panel" class="people-panel panel" hidden>
          <div class="people-heading"><div><p class="eyebrow">MEET YOUR COMMUNITY</p><h2>Find Friendly people</h2></div><button class="soft-btn" id="close-people" type="button">Close</button></div>
          <form id="people-search" class="people-search"><input name="query" minlength="2" maxlength="24" placeholder="Search by username…" autocomplete="off" required><button class="primary-btn compact" type="submit">Search</button></form>
          <div id="people-results" class="people-results"><p class="people-empty">Search for a username to discover people.</p></div>
        </section>
        <section id="games-panel" class="games-panel panel" hidden><div class="people-heading"><div><p class="eyebrow">PLAY A LITTLE</p><h2>Friendly Games</h2></div><button class="soft-btn" id="close-games" type="button">Close</button></div><div id="games-root"></div></section>
        <section id="notifications-panel" class="notifications-panel panel" hidden><div class="people-heading"><div><p class="eyebrow">YOUR UPDATES</p><h2>Notifications</h2></div><button class="soft-btn" id="mark-all-read" type="button">Mark all read</button><button class="soft-btn" id="close-notifications" type="button">Close</button></div><div class="notification-toolbar"><button type="button" class="active" data-notification-filter="all">All</button><button type="button" data-notification-filter="unread">Unread</button></div><div id="notifications-list"></div></section>
        <section id="chat-panel" class="chat-panel panel" hidden>
          <div class="people-heading"><div><p class="eyebrow">SAY HELLO</p><h2>Friendly Chat</h2></div><button class="soft-btn" id="close-chat" type="button">Close</button></div>
          <div class="chat-layout"><aside class="chat-list-column"><button class="chat-room-btn" id="open-public-chat" type="button">♡ Public Community Chat</button><div class="chat-list-tabs"><button type="button" class="active" data-chat-filter="private">Private</button><button type="button" data-chat-filter="group">Groups</button></div><form id="new-dm-form" class="new-dm-form"><input name="username" minlength="3" maxlength="24" placeholder="Start private chat · username" required><button class="primary-btn compact" type="submit">Go</button></form><form id="new-group-form" class="new-group-form" hidden><input name="title" maxlength="60" placeholder="Group name" required><input name="members" placeholder="Usernames, separated by commas" required><button class="primary-btn compact" type="submit">Create group</button></form><div id="chat-list" class="chat-list"></div></aside>
          <section class="chat-room"><div class="chat-room-heading"><b id="chat-title">Public Community Chat</b><small>Be kind and keep it friendly.</small></div><div id="chat-messages" class="chat-messages"></div><form id="chat-send-form" class="chat-send-form"><input name="content" maxlength="2000" placeholder="Write a message…" required><button class="primary-btn compact" type="submit">Send</button></form><p id="chat-notice" class="notice"></p></section></div>
        </section>
        <section class="composer panel"><div class="composer-top"><div class="avatar">B</div><div><b>Share a moment</b><small>Something lovely to share?</small></div></div><form id="post-form"><textarea name="caption" maxlength="1200" rows="2" placeholder="What's happening in your world?"></textarea><div class="composer-bottom"><input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a photo (max 8 MB)"/><button class="primary-btn compact" type="submit">Share ♡</button></div></form><p id="home-notice" class="notice"></p></section>
        <div class="feed-heading feed-toolbar"><div><p class="eyebrow">YOUR COMMUNITY</p><h2 id="feed-title">Latest moments</h2><p class="feed-subtitle">Fresh updates from the Friendly community.</p></div><button class="soft-btn" id="refresh" type="button" aria-label="Refresh feed">↻ Refresh</button></div><div class="feed-tabs" role="tablist" aria-label="Feed type"><button type="button" role="tab" aria-selected="true" class="active" data-feed-mode="all">For You</button><button type="button" role="tab" aria-selected="false" data-feed-mode="following">Following</button><button type="button" role="tab" aria-selected="false" data-feed-mode="saved">Saved</button></div>
        <section id="feed" class="feed"><div class="loading-card panel">Loading your feed…</div></section>
      </section>
      <aside class="right-panel"><div class="mini-card"><p class="eyebrow">A LITTLE REMINDER</p><h3>Be kind.<br>Stay Friendly. <span>✿</span></h3><p>Every connection starts with a hello.</p></div><div class="mini-card feature-card"><p class="eyebrow">FRIENDLY PROMISE</p><h3>Your space,<br>your people.</h3><p>More ways to connect are being built step by step.</p></div><div class="side-credit">Developer By Borhan · <a href="/admin.html">Friendly Control</a></div></aside>
    </main>
    <nav class="bottom-nav" aria-label="Main navigation">${navItem("home","Home",true)}${navItem("chat","Chat")}${navItem("create","Create")}${navItem("games","Games")}${navItem("profile","Profile")}</nav>
  </div>`;
  let showingSaved=false;
  let showingFollowing=false;
  const chatPanel=document.querySelector("#chat-panel");
  const gamesPanel=document.querySelector("#games-panel");
  const gamesRoot=document.querySelector("#games-root");
  const notificationsPanel=document.querySelector("#notifications-panel");
  const pageSections={
    home:[".welcome-banner","#stories-panel",".composer",".feed-heading","#feed"],
    discover:["#people-panel"],
    stories:["#stories-panel"],
    chat:["#chat-panel"],
    create:[".composer"],
    games:["#games-panel"],
    profile:["#profile-panel"],
    notifications:["#notifications-panel"]
  };
  const allPageSections=Object.values(pageSections).flat().filter((value,index,array)=>array.indexOf(value)===index);
  function activatePage(page){
    allPageSections.forEach(selector=>{const node=document.querySelector(selector);if(node)node.hidden=true;});
    (pageSections[page]||pageSections.home).forEach(selector=>{const node=document.querySelector(selector);if(node)node.hidden=false;});
    document.querySelectorAll("[data-page]").forEach(button=>button.classList.toggle("selected",button.dataset.page===page));
    window.scrollTo({top:0,behavior:"smooth"});
  }
  activatePage("home");
  async function openGames(){activatePage("games");games.render(gamesRoot);}
  document.querySelector("#close-games").addEventListener("click",()=>activatePage("home"));
  document.querySelector("#notifications-btn").addEventListener("click",async()=>{activatePage("notifications");await loadNotifications();});
  document.querySelector("#close-notifications").addEventListener("click",()=>activatePage("home"));
  document.querySelector("#mark-all-read").addEventListener("click",async()=>{try{await notifications.markAllRead();await loadNotifications();}catch(e){showHomeNotice(e.message,true);}});
  let notificationFilter="all";
  document.querySelectorAll("[data-notification-filter]").forEach(button=>button.addEventListener("click",async()=>{notificationFilter=button.dataset.notificationFilter;document.querySelectorAll("[data-notification-filter]").forEach(item=>item.classList.toggle("active",item===button));await loadNotifications();}));
  async function loadNotifications(){const box=document.querySelector("#notifications-list");box.innerHTML='<p class="people-empty">Loading…</p>';try{const rows=await notifications.list(40,{unreadOnly:notificationFilter==="unread"});box.innerHTML=rows.length?rows.map(n=>`<article class="notification-row ${n.is_read?"read":"unread"}"><div class="notification-copy"><b>${escapeHtml(n.actor?.username||"Friendly")}</b><p>${escapeHtml(n.body)}</p><small>${new Date(n.created_at).toLocaleString()}</small></div>${n.is_read?"":`<button type="button" class="notification-read-btn" data-notification-read="${n.id}">Mark read</button>`}</article>`).join(""):'<p class="people-empty">You are all caught up. ♡</p>';box.querySelectorAll("[data-notification-read]").forEach(button=>button.addEventListener("click",async()=>{button.disabled=true;try{await notifications.markRead(button.dataset.notificationRead);await loadNotifications();}catch(error){showHomeNotice(error.message,true);button.disabled=false;}}));await updateNotificationCount();}catch(e){box.textContent=e.message;}}
  async function updateNotificationCount(){try{const count=await notifications.unreadCount();document.querySelector("#notification-count").textContent=count?String(count):"";}catch{}}
  void updateNotificationCount();
  let activeChatId="00000000-0000-0000-0000-000000000001";
  let chatSubscription=null;
  const chatNotice=(message,isError=false)=>{const n=document.querySelector("#chat-notice");if(n){n.textContent=message;n.dataset.error=String(isError);}};
  async function refreshChat(){const box=document.querySelector("#chat-messages");try{const rows=await chat.listMessages(activeChatId);box.innerHTML=rows.length?rows.map(m=>'<article class="chat-message '+(m.is_mine?"mine":"")+'" data-message-id="'+m.id+'"><b>'+escapeHtml(m.username)+'</b><p>'+escapeHtml(m.content)+'</p><small>'+new Date(m.created_at).toLocaleString()+'</small>'+(m.is_mine?'<button type="button" class="chat-delete-btn" data-delete-message="'+m.id+'" aria-label="Delete your message">Delete</button>':'')+'</article>').join(''):'<p class="people-empty">No messages yet. Say hello! ♡</p>';box.querySelectorAll("[data-delete-message]").forEach(button=>button.addEventListener("click",async()=>{if(!window.confirm("Delete this message?"))return;button.disabled=true;try{await chat.deleteMessage(button.dataset.deleteMessage);await refreshChat();}catch(error){chatNotice(error.message,true);button.disabled=false;}}));box.scrollTop=box.scrollHeight;}catch(e){box.textContent=e.message;}}
  let chatFilter="private";async function loadChatList(){const box=document.querySelector("#chat-list");try{const rows=chatFilter==="group"?await chat.listGroupChats():await chat.listPrivateChats();box.innerHTML=rows.length?rows.map(c=>'<button type="button" class="chat-list-item" data-chat-id="'+c.id+'" data-chat-title="'+escapeHtml(c.title||"Chat")+'"><b>'+escapeHtml(c.title||"Chat")+'</b><small>'+(chatFilter==="group"?"Group conversation":"Private conversation")+'</small></button>').join(""):'<p class="people-empty">'+(chatFilter==="group"?"No groups yet. Create one above.":"Your private chats will appear here.")+'</p>';box.querySelectorAll("[data-chat-id]").forEach(btn=>btn.addEventListener("click",()=>openChat(btn.dataset.chatId,btn.dataset.chatTitle)));}catch(e){box.innerHTML='<p class="people-empty error">'+escapeHtml(e.message)+'</p>';}}
  async function openChat(id="00000000-0000-0000-0000-000000000001",title="Public Community Chat"){activatePage("chat");activeChatId=id;document.querySelector("#chat-title").textContent=title;await refreshChat();await loadChatList();if(chatSubscription)await supabase.removeChannel(chatSubscription);chatSubscription=supabase.channel("friendly-chat-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"chat_id=eq."+id},()=>void refreshChat()).subscribe();}
  document.querySelector("#story-viewer-close").addEventListener("click",closeStory);\n  document.querySelector("#story-viewer").addEventListener("click",e=>{if(e.target.id==="story-viewer")closeStory();});\n  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeStory();});\n    document.querySelector("#close-chat").addEventListener("click",async()=>{if(chatSubscription){await supabase.removeChannel(chatSubscription);chatSubscription=null;}activatePage("home");});
  document.querySelector("#open-public-chat").addEventListener("click",()=>openChat());
  document.querySelector("#new-dm-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;try{const c=await chat.openDirectChat(f.elements.username.value);await openChat(c.id,c.title);f.reset();}catch(err){chatNotice(err.message,true);}finally{b.disabled=false;}});\n  document.querySelectorAll("[data-chat-filter]").forEach(button=>button.addEventListener("click",async()=>{chatFilter=button.dataset.chatFilter;document.querySelectorAll("[data-chat-filter]").forEach(tab=>tab.classList.toggle("active",tab===button));document.querySelector("#new-dm-form").hidden=chatFilter!=="private";document.querySelector("#new-group-form").hidden=chatFilter!=="group";await loadChatList();}));\n  document.querySelector("#new-group-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;try{const usernames=f.elements.members.value.split(",").map(x=>x.trim()).filter(Boolean);const group=await chat.createGroupChat({title:f.elements.title.value,usernames});f.reset();chatFilter="group";document.querySelectorAll("[data-chat-filter]").forEach(tab=>tab.classList.toggle("active",tab.dataset.chatFilter==="group"));document.querySelector("#new-dm-form").hidden=true;document.querySelector("#new-group-form").hidden=false;await openChat(group.id,group.title);}catch(err){chatNotice(err.message,true);}finally{b.disabled=false;}});
  document.querySelector("#chat-send-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;try{await chat.sendMessage(activeChatId,f.elements.content.value);f.reset();await refreshChat();}catch(err){chatNotice(err.message,true);}finally{b.disabled=false;}});
  document.querySelector("#signout").addEventListener("click", async () => { const { error } = await supabase.auth.signOut(); if (error) showHomeNotice(error.message, true); });
  document.querySelector("#refresh").addEventListener("click", () => loadPosts(feed,content,showingSaved));
  document.querySelectorAll("[data-feed-mode]").forEach(button=>button.addEventListener("click",async()=>{const mode=button.dataset.feedMode;showingSaved=mode==="saved";showingFollowing=mode==="following";document.querySelectorAll("[data-feed-mode]").forEach(tab=>{const active=tab===button;tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));});document.querySelector("#feed-title").textContent=showingSaved?"Saved moments":showingFollowing?"Following":"Latest moments";document.querySelector(".feed-subtitle").textContent=showingSaved?"Posts you saved for later.":showingFollowing?"Updates from people you follow.":"Fresh updates from the Friendly community.";await loadPosts(feed,content,showingSaved,showingFollowing);}));
  document.querySelectorAll("[data-page]").forEach(button=>button.addEventListener("click",async()=>{
    const page=button.dataset.page;
    activatePage(page);
    if(page==="chat") await openChat();
    if(page==="games") games.render(gamesRoot);
    if(page==="profile") await loadMyProfile(profiles);
    if(page==="discover") document.querySelector("#people-search input")?.focus();
    if(page==="stories") await loadStories(stories);
  }));
  const profilePanel = document.querySelector("#profile-panel");
  document.querySelector("#profile-chip").addEventListener("click", async () => { activatePage("profile"); await loadMyProfile(profiles); await loadProfileTab(supabase, stories, "posts"); });
  document.querySelectorAll("[data-profile-tab]").forEach(button => button.addEventListener("click", async () => {
    document.querySelectorAll("[data-profile-tab]").forEach(tab => tab.classList.toggle("active", tab === button));
    await loadProfileTab(supabase, stories, button.dataset.profileTab);
  }));
  document.querySelector("#close-profile").addEventListener("click", () => activatePage("home"));
  document.querySelector("#profile-form").addEventListener("submit", async event => { event.preventDefault(); const form=event.currentTarget, button=form.querySelector("button"); button.disabled=true; try { let avatarUrl=form.elements.avatarUrl.value; if(form.elements.avatarFile.files[0]) avatarUrl=await media.uploadImage(form.elements.avatarFile.files[0],"avatars"); await profiles.updateMyProfile({bio:form.elements.bio.value,avatarUrl}); form.elements.avatarFile.value=""; showHomeNotice("Profile saved."); await loadMyProfile(profiles); } catch(error){showHomeNotice(error.message,true);} finally{button.disabled=false;} });
  document.querySelector("#story-form").addEventListener("submit", async event => { event.preventDefault(); const form=event.currentTarget, button=form.querySelector("button"); button.disabled=true; try { const file=form.elements.imageFile.files[0]; const imageUrl=await media.uploadImage(file,"stories"); await stories.createStory({imageUrl,caption:form.elements.caption.value}); form.reset(); showHomeNotice("Your story is live for 24 hours."); await loadStories(stories); } catch(error){showHomeNotice(error.message,true);} finally{button.disabled=false;} });
  document.querySelector("#refresh-stories").addEventListener("click", () => loadStories(stories));
  loadStories(stories);
  const peoplePanel = document.querySelector("#people-panel");
  document.querySelector("#search-btn").addEventListener("click", () => {
    activatePage("discover");
    document.querySelector("#people-search input")?.focus();
  });
  document.querySelector("#close-people").addEventListener("click", () => activatePage("home"));
  document.querySelector("#people-search").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget, query = form.elements.query.value.trim();
    const button = form.querySelector("button");
    const results = document.querySelector("#people-results");
    button.disabled = true; results.innerHTML = '<p class="people-empty">Searching…</p>';
    try {
      const members = await follows.searchMembers(query);
      results.innerHTML = members.length ? members.map(member => `<article class="person-row">
        <div class="person-avatar">${member.avatar_url ? `<img src="${escapeHtml(member.avatar_url)}" alt="" loading="lazy">` : initials(member.username)}</div>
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
    event.preventDefault();
    const postForm=event.currentTarget;
    const formData=new FormData(postForm);
    const button=postForm.querySelector("button");
    button.disabled=true;
    try {
      const file=postForm.elements.imageFile.files[0];
      const imageUrl=file?await media.uploadImage(file,"posts"):"";
      await feed.createPost({caption:formData.get("caption"),imageUrl});
      postForm.reset();
      showHomeNotice("Your post is live! ♡");
      activatePage("home");
      await loadPosts(feed,content,showingSaved);
    } catch(error) {
      showHomeNotice(error.message,true);
    } finally {
      button.disabled=false;
    }
  });
  loadPosts(feed,content);
}
function showHomeNotice(message, isError = false) {
  const node = document.querySelector("#home-notice"); if (node) { node.textContent = message; node.dataset.error = String(isError); }
}
async function loadPosts(feed,content,savedOnly=false,followingOnly=false) {
  const target = document.querySelector("#feed"); if (!target) return;
  target.innerHTML = '<div class="loading-card panel">Loading your feed…</div>';
  try {
    const posts = await feed.listPosts({followingOnly});
    const saved = content ? await content.savedIds(posts.map(p=>p.id)) : new Set();
    const visiblePosts = savedOnly ? posts.filter(post=>saved.has(post.id)) : posts;
    target.innerHTML = visiblePosts.length ? visiblePosts.map(post => `<article class="post panel" data-post="${post.id}">
      <header class="post-author"><div class="post-avatar">${post.profiles?.avatar_url ? `<img src="${escapeHtml(post.profiles.avatar_url)}" alt="">` : initials(post.profiles?.username)}</div><div class="post-author-meta"><strong>@${escapeHtml(post.profiles?.username || "friendly_member")}</strong><small>${new Date(post.created_at).toLocaleString()}</small></div><span class="post-community-tag">FRIENDLY</span></header>
      ${post.caption ? `<p class="post-caption">${escapeHtml(post.caption)}</p>` : ""}
      ${post.image_url ? `<div class="post-media-frame"><img class="post-image" src="${escapeHtml(post.image_url)}" alt="Community post" loading="lazy" referrerpolicy="no-referrer"></div>` : ""}
      <div class="post-actions"><button class="like-btn ${post.liked_by_me ? "liked" : ""}" data-like="${post.id}">${post.liked_by_me ? "♥" : "♡"} <span>${post.liked_by_me ? "Liked" : "Like"}</span></button><button class="soft-btn save-post ${saved.has(post.id)?"saved":""}" data-save-post="${post.id}">${saved.has(post.id)?"Saved":"Save"}</button><button class="soft-btn" data-report-post="${post.id}">Report</button><span class="post-counts">${post.like_count} likes · ${post.comment_count} comments</span></div>
      <section class="comments-area"><div class="comment-list" id="comments-${post.id}"><small>Loading comments…</small></div>
      <form class="comment-form" data-comment-form="${post.id}"><input name="body" maxlength="800" required placeholder="Write a kind comment…"><button type="submit" aria-label="Send comment">➤</button></form></section>
    </article>`).join("") : '<div class="panel empty"><div class="empty-heart">♡</div><h3>Your feed is waiting for its first moment</h3><p>Share something lovely with the community.</p></div>';

    target.querySelectorAll("[data-save-post]").forEach(button=>button.addEventListener("click",async()=>{button.disabled=true;try{await content.toggleSaved(button.dataset.savePost);await loadPosts(feed,content);}catch(error){showHomeNotice(error.message,true);button.disabled=false;}}));
    target.querySelectorAll("[data-report-post]").forEach(button=>button.addEventListener("click",async()=>{if(!window.confirm("Report this post to Friendly moderators?"))return;button.disabled=true;try{await content.reportPost(button.dataset.reportPost);showHomeNotice("Report sent. Thank you for helping keep Friendly safe.");}catch(error){showHomeNotice(error.message,true);}finally{button.disabled=false;}}));
    target.querySelectorAll("[data-like]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      try { await feed.toggleLike(button.dataset.like); await loadPosts(feed,content,savedOnly); }
      catch (error) { showHomeNotice(error.message, true); button.disabled = false; }
    }));
    target.querySelectorAll("[data-comment-form]").forEach(form => form.addEventListener("submit", async event => {
      event.preventDefault();
      const input = form.elements.body, button = form.querySelector("button");
      button.disabled = true;
      try { await feed.addComment(form.dataset.commentForm, input.value); input.value = ""; await loadPosts(feed,content,savedOnly); }
      catch (error) { showHomeNotice(error.message, true); }
      finally { button.disabled = false; }
    }));
    for (const post of visiblePosts) {
      const list = document.querySelector(`#comments-${post.id}`);
      if (!list) continue;
      try {
        const comments = await feed.listComments(post.id, { limit: 5 });
        list.innerHTML = comments.length ? comments.map(comment => `<p class="comment-item"><b>${escapeHtml(comment.profile?.username || "Member")}</b> ${escapeHtml(comment.body)}</p>`).join("") : '<small class="no-comments">Be the first to leave a kind comment.</small>';
      } catch (error) { list.innerHTML = '<small class="no-comments">Comments could not be loaded.</small>'; }
    }
  } catch (error) { target.innerHTML = `<div class="panel notice error">${escapeHtml(error.message)}</div>`; }
}
async function loadMyProfile(profiles) {
  const summary=document.querySelector("#profile-summary"), form=document.querySelector("#profile-form");
  try {
    const p=await profiles.getMyProfile();
    summary.innerHTML=`<div class="profile-cover" aria-hidden="true"><span>✦ FRIENDLY MEMBER</span><b>Be Happy · Be Friendly</b></div><div class="profile-identity"><div class="profile-avatar">${p.avatar_url ? `<img src="${escapeHtml(p.avatar_url)}" alt="Profile photo">` : initials(p.username)}</div><div class="profile-name"><b>@${escapeHtml(p.username)}</b><small>${escapeHtml(p.bio || "A member of the Friendly community")}</small></div></div><div class="profile-stats"><div><b>${Number(p.follower_count)||0}</b><small>Followers</small></div><div><b>${Number(p.following_count)||0}</b><small>Following</small></div></div>`;
    form.elements.bio.value=p.bio||""; form.elements.avatarUrl.value=p.avatar_url||"";
  } catch(error){summary.textContent=error.message;}
}
async function loadProfileTab(supabase, stories, tab) {
  const target=document.querySelector("#profile-content");
  if(!target)return;
  target.innerHTML='<p class="people-empty">Loading…</p>';
  try {
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError)throw authError;
    if(!user)throw new Error("Please sign in first.");
    if(tab==="stories") {
      const rows=(await stories.listActive()).filter(row=>row.is_mine);
      target.innerHTML=rows.length?'<div class="profile-story-grid">'+rows.map(row=>`<article class="profile-story-card"><img src="${escapeHtml(row.image_url)}" alt="Your story" loading="lazy"><div><b>${escapeHtml(row.caption||"Friendly moment")}</b><small>Expires ${new Date(row.expires_at).toLocaleString()}</small></div></article>`).join("")+'</div>':'<p class="people-empty">You have no active stories.</p>';
      return;
    }
    let postIds=null;
    if(tab==="saved") {
      const {data:saved,error}=await supabase.from("saved_posts").select("post_id").eq("user_id",user.id).limit(60);
      if(error)throw error;
      postIds=(saved||[]).map(row=>row.post_id);
      if(!postIds.length){target.innerHTML='<p class="people-empty">No saved posts yet.</p>';return;}
    }
    let query=supabase.from("posts").select("id,user_id,caption,image_url,created_at");
    query=tab==="posts"?query.eq("user_id",user.id):query.in("id",postIds);
    const {data:posts,error:postError}=await query.order("created_at",{ascending:false}).limit(60);
    if(postError)throw postError;
    const rows=posts||[];
    if(!rows.length){target.innerHTML='<p class="people-empty">No posts to show yet.</p>';return;}
    const ids=[...new Set(rows.map(row=>row.user_id))];
    const {data:profiles,error:profileError}=await supabase.from("profiles").select("id,username,avatar_url").in("id",ids);
    if(profileError)throw profileError;
    const byId=new Map((profiles||[]).map(profile=>[profile.id,profile]));
    target.innerHTML=rows.map(post=>{
      const author=byId.get(post.user_id);
      return `<article class="profile-post-card"><div class="profile-post-author"><span class="profile-post-avatar">${author?.avatar_url?`<img src="${escapeHtml(author.avatar_url)}" alt="">`:initials(author?.username)}</span><div><b>@${escapeHtml(author?.username||"Member")}</b><small>${new Date(post.created_at).toLocaleString()}</small></div></div>${post.caption?`<p>${escapeHtml(post.caption)}</p>`:""}${post.image_url?`<img class="profile-post-image" src="${escapeHtml(post.image_url)}" alt="Post photo" loading="lazy">`:""}</article>`;
    }).join("");
  } catch(error) { target.innerHTML=`<p class="people-empty error">${escapeHtml(error.message)}</p>`; }
}
async function loadStories(stories) {
  const target=document.querySelector("#stories-list"); if(!target)return;
  target.innerHTML='<p class="people-empty">Loading stories…</p>';
  try {
    const rows=await stories.listActive();
    target.innerHTML=rows.length?rows.map((s,i)=>`<article class="story-card"><button type="button" class="story-open" data-open-story="${i}" aria-label="View story by ${escapeHtml(s.profile?.username||"Member")}"><img src="${escapeHtml(s.image_url)}" alt="" loading="lazy"><span><b>@${escapeHtml(s.profile?.username||"Member")}</b><small>${escapeHtml(s.caption||"A Friendly moment")}</small><small>${Math.max(0,Math.ceil((new Date(s.expires_at)-Date.now())/3600000))}h left</small></span></button>${s.is_mine?`<button class="story-delete" data-delete-story="${s.id}" aria-label="Delete story">×</button>`:""}</article>`).join(""):'<p class="people-empty">No active stories yet. Add the first one!</p>';
    target.querySelectorAll("[data-open-story]").forEach(btn=>btn.addEventListener("click",()=>openStory(rows[Number(btn.dataset.openStory)])));
    target.querySelectorAll("[data-delete-story]").forEach(btn=>btn.addEventListener("click",async()=>{btn.disabled=true;try{await stories.deleteStory(btn.dataset.deleteStory);await loadStories(stories);}catch(error){showHomeNotice(error.message,true);btn.disabled=false;}}));
  } catch(error){target.innerHTML=`<p class="people-empty error">${escapeHtml(error.message)}</p>`;}
}
function openStory(story){const viewer=document.querySelector("#story-viewer");if(!viewer||!story)return;viewer.querySelector("#story-viewer-image").src=story.image_url;viewer.querySelector("#story-viewer-author").textContent="@"+(story.profile?.username||"Member");viewer.querySelector("#story-viewer-text").textContent=story.caption||"";viewer.hidden=false;document.body.classList.add("story-viewing");}
function closeStory(){const viewer=document.querySelector("#story-viewer");if(!viewer)return;viewer.hidden=true;viewer.querySelector("#story-viewer-image").removeAttribute("src");document.body.classList.remove("story-viewing");}
async function start() {
  let supabase;
  try { supabase = await getSupabase(); window.friendlySupabase = supabase; }
  catch (error) { root.innerHTML = `<main class="center"><section class="auth-card"><h2>Friendly setup needed</h2><p>${escapeHtml(error.message)}</p></section></main>`; return; }
  const feed = createFeedModule(supabase);
  const follows = createFollowModule(supabase);
  const profiles = createProfileModule(supabase);
  const stories = createStoriesModule(supabase);
  const chat = createChatModule(supabase);
  const media = createMediaModule(supabase);
  const games = createGamesModule();
  const notifications = createNotificationsModule(supabase);
  const content = createContentModule(supabase);
  const render = async session => session ? homeScreen(supabase, feed, follows, profiles, stories, chat, media, games, notifications, content) : authScreen();
  const sessionCheck = supabase.auth.getSession();
  const startupTimeout = new Promise((_, reject) => {
    setTimeout(() => reject(new Error("Friendly startup timed out while connecting to Supabase. Check your connection and reload.")), 15000);
  });
  const { data: { session }, error } = await Promise.race([sessionCheck, startupTimeout]);
  if (error) { authScreen(); notice(error.message, true); return; }
  await render(session);
  supabase.auth.onAuthStateChange((_event, nextSession) => { void render(nextSession); });
}
start().catch(error => { root.innerHTML = `<main class="center"><section class="auth-card"><h2>Friendly could not start</h2><p>${escapeHtml(error.message)}</p></section></main>`; });