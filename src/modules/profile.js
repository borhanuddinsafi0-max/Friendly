export function createProfileModule(supabase) {
  async function getMyProfile() {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Please sign in first.");
    const { data, error } = await supabase.from("profiles").select("id, username, bio, avatar_url, created_at").eq("id", user.id).single();
    if (error) throw error;
    const [followers, following] = await Promise.all([
      supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", user.id),
      supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", user.id)
    ]);
    if (followers.error) throw followers.error;
    if (following.error) throw following.error;
    return { ...data, follower_count: followers.count ?? 0, following_count: following.count ?? 0 };
  }
  async function updateMyProfile({ bio, avatarUrl }) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Please sign in first.");
    const cleanBio = String(bio ?? "").trim().slice(0, 160);
    const cleanAvatar = String(avatarUrl ?? "").trim();
    if (cleanAvatar && !/^https:\/\//i.test(cleanAvatar)) throw new Error("Avatar link must use HTTPS.");
    const { data, error } = await supabase.from("profiles").update({ bio: cleanBio, avatar_url: cleanAvatar || null }).eq("id", user.id).select("id, username, bio, avatar_url, created_at").single();
    if (error) throw error;
    return data;
  }
  return { getMyProfile, updateMyProfile };
}