export function createFollowModule(supabase) {
  async function currentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    return user;
  }

  async function searchMembers(query, { limit = 12 } = {}) {
    const user = await currentUser();
    const term = String(query ?? "").trim().replace(/^@/, "").slice(0, 24);
    if (term.length < 2) return [];
    const { data: members, error } = await supabase.from("profiles")
      .select("id, username, bio, avatar_url")
      .ilike("username", `%${term}%`).neq("id", user.id)
      .order("username", { ascending: true }).limit(limit);
    if (error) throw error;
    const rows = members ?? [];
    if (!rows.length) return [];
    const { data: edges, error: followError } = await supabase.from("follows")
      .select("following_id").eq("follower_id", user.id)
      .in("following_id", rows.map(row => row.id));
    if (followError) throw followError;
    const followed = new Set((edges ?? []).map(row => row.following_id));
    return rows.map(member => ({ ...member, is_following: followed.has(member.id) }));
  }

  async function follow(targetUserId) {
    const user = await currentUser();
    if (user.id === targetUserId) throw new Error("You cannot follow yourself.");
    const { error } = await supabase.from("follows")
      .insert({ follower_id: user.id, following_id: targetUserId });
    if (error && error.code !== "23505") throw error;
  }

  async function unfollow(targetUserId) {
    const user = await currentUser();
    const { error } = await supabase.from("follows").delete()
      .eq("follower_id", user.id).eq("following_id", targetUserId);
    if (error) throw error;
  }

  async function isFollowing(targetUserId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data, error } = await supabase.from("follows").select("follower_id")
      .eq("follower_id", user.id).eq("following_id", targetUserId).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  return { searchMembers, follow, unfollow, isFollowing };
}