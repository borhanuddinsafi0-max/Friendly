export function createFollowModule(supabase) {
  async function follow(targetUserId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    if (user.id === targetUserId) throw new Error("You cannot follow yourself.");
    const { error } = await supabase.from("follows")
      .insert({ follower_id: user.id, following_id: targetUserId });
    if (error && error.code !== "23505") throw error;
  }
  async function unfollow(targetUserId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    const { error } = await supabase.from("follows")
      .delete().eq("follower_id", user.id).eq("following_id", targetUserId);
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
  return { follow, unfollow, isFollowing };
}