export function createNotificationsModule(supabase){
 async function list(limit=25){const {data,error}=await supabase.from("notifications").select("id,actor_id,kind,entity_id,body,is_read,created_at").order("created_at",{ascending:false}).limit(limit);if(error)throw error;const rows=data||[];const ids=[...new Set(rows.map(x=>x.actor_id).filter(Boolean))];if(!ids.length)return rows.map(x=>({...x,actor:null}));const {data:profiles,error:pe}=await supabase.from("profiles").select("id,username").in("id",ids);if(pe)throw pe;const map=new Map((profiles||[]).map(p=>[p.id,p]));return rows.map(x=>({...x,actor:map.get(x.actor_id)||null}));}
 async function unreadCount(){const {count,error}=await supabase.from("notifications").select("id",{count:"exact",head:true}).eq("is_read",false);if(error)throw error;return count||0;}
 async function markRead(id){const {error}=await supabase.from("notifications").update({is_read:true}).eq("id",id);if(error)throw error;}
 async function markAllRead(){const {error}=await supabase.from("notifications").update({is_read:true}).eq("is_read",false);if(error)throw error;}
 return {list,unreadCount,markRead,markAllRead};
}