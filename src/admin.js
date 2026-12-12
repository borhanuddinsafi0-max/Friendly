import {getSupabase} from "./lib/supabase.js";
const root=document.querySelector("#admin-root");
const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let db;
async function start(){
 db=await getSupabase();
 document.querySelector("#admin-signout").addEventListener("click",async()=>{await db.auth.signOut();location.href="/";});
 const {data:{session},error:se}=await db.auth.getSession();if(se)throw se;if(!session){root.innerHTML='<h2>Admin sign-in required</h2><p>Please sign in through Friendly first, then open this dashboard.</p><a href="/">Go to Friendly</a>';return;}
 const {data:role,error}=await db.from("admin_roles").select("role").eq("user_id",session.user.id).maybeSingle();
 if(error)throw error;
 if(!role){root.innerHTML='<h2>🔒 Admin access only</h2><p>Your account has not been assigned a Friendly Control role.</p><p>For safety, administrator access must be granted by the project owner in Supabase. No user can promote themselves.</p><a href="/">Return to Friendly</a>';return;}
 await render(role.role);
}
async function render(role){
 const [users,posts,reports]=await Promise.all([
 db.from("profiles").select("id",{count:"exact",head:true}),
 db.from("posts").select("id",{count:"exact",head:true}),
 db.from("content_reports").select("id,target_type,target_id,reason,status,created_at").order("created_at",{ascending:false}).limit(50)
 ]);
 if(users.error)throw users.error;if(posts.error)throw posts.error;if(reports.error)throw reports.error;
 root.innerHTML=`<div class="admin-role">Signed in as <b>${safe(role.replace("_"," "))}</b></div><div class="admin-stats"><article><small>MEMBERS</small><strong>${users.count||0}</strong></article><article><small>POSTS</small><strong>${posts.count||0}</strong></article><article><small>REPORTS</small><strong>${reports.data.length}</strong></article></div><div class="admin-section-head"><h2>Moderation queue</h2><button id="admin-refresh" class="soft-btn">Refresh</button></div><div class="report-list">${reports.data.length?reports.data.map(r=>`<article class="report-card"><div><b>${safe(r.target_type)} · ${safe(r.target_id)}</b><p>${safe(r.reason)}</p><small>${new Date(r.created_at).toLocaleString()} · ${safe(r.status)}</small></div><select data-report-status="${r.id}"><option value="open" ${r.status==="open"?"selected":""}>Open</option><option value="reviewing" ${r.status==="reviewing"?"selected":""}>Reviewing</option><option value="resolved" ${r.status==="resolved"?"selected":""}>Resolved</option><option value="dismissed" ${r.status==="dismissed"?"selected":""}>Dismissed</option></select></article>`).join(""):'<p class="people-empty">No reports. Great!</p>'}</div>`;
 root.querySelector("#admin-refresh").addEventListener("click",()=>render(role));
 root.querySelectorAll("[data-report-status]").forEach(select=>select.addEventListener("change",async()=>{select.disabled=true;const {error}=await db.from("content_reports").update({status:select.value}).eq("id",select.dataset.reportStatus);if(error){alert(error.message);select.disabled=false;}else select.disabled=false;}));
}
start().catch(e=>{root.innerHTML='<h2>Friendly Control could not load</h2><p>'+safe(e.message)+'</p>';});
