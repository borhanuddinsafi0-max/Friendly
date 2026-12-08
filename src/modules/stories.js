export function createStoriesModule(supabase) {
  async function listActive({ limit = 30 } = {}) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Please sign in first.");
    const { data, error } = await supabase.from("stories").select("id, user_id, image_url, caption, created_at, expires_at").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(limit);
    if (error) throw error;
    const rows = data ?? [];
    if (!rows.length) return [];
    const ids = [...new Set(rows.map(row => row.user_id))];
    const { data: profiles, error: profileError } = await supabase.from("profiles").select("id, username, avatar_url").in("id", ids);
    if (profileError) throw profileError;
    const map = new Map((profiles ?? []).map(row => [row.id, row]));
    return rows.map(row => ({ ...row, profile: map.get(row.user_id) ?? null, is_mine: row.user_id === user.id }));
  }
  async function createStory({ imageUrl, caption }) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Please sign in first.");
    const url = String(imageUrl ?? "").trim(), text = String(caption ?? "").trim().slice(0, 240);
    if (!/^https:\/\//i.test(url)) throw new Error("Story photo link must use HTTPS.");
    const { data, error } = await supabase.from("stories").insert({ user_id: user.id, image_url: url, caption: text }).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteStory(storyId) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Please sign in first.");
    const { error } = await supabase.from("stories").delete().eq("id", storyId).eq("user_id", user.id);
    if (error) throw error;
  }
  return { listActive, createStory, deleteStory };
}