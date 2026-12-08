export function createFeedModule(supabase) {
  async function listPosts({ limit = 30 } = {}) {
    const { data, error } = await supabase.from("posts")
      .select("id, user_id, caption, image_url, created_at, profiles!posts_user_id_fkey(username, avatar_url)")
      .eq("visibility", "public").order("created_at", { ascending: false }).limit(limit);
    if (error) throw error;
    return data ?? [];
  }
  async function createPost({ caption, imageUrl }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    const cleanCaption = String(caption ?? "").trim().slice(0, 1200);
    const cleanImage = String(imageUrl ?? "").trim();
    if (!cleanCaption && !cleanImage) throw new Error("Write a caption or add a photo.");
    if (cleanImage && !/^https:\/\//i.test(cleanImage)) throw new Error("Photo URL must use HTTPS.");
    const { data, error } = await supabase.from("posts")
      .insert({ user_id: user.id, caption: cleanCaption, image_url: cleanImage || null })
      .select().single();
    if (error) throw error;
    return data;
  }
  async function toggleLike(postId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    const { data: existing, error: readError } = await supabase.from("post_likes")
      .select("post_id").eq("post_id", postId).eq("user_id", user.id).maybeSingle();
    if (readError) throw readError;
    if (existing) {
      const { error } = await supabase.from("post_likes").delete()
        .eq("post_id", postId).eq("user_id", user.id);
      if (error) throw error;
      return false;
    }
    const { error } = await supabase.from("post_likes").insert({ post_id: postId, user_id: user.id });
    if (error) throw error;
    return true;
  }
  async function addComment(postId, body) {
    const text = String(body ?? "").trim().slice(0, 800);
    if (!text) throw new Error("Comment cannot be empty.");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    const { data, error } = await supabase.from("post_comments")
      .insert({ post_id: postId, user_id: user.id, body: text }).select().single();
    if (error) throw error;
    return data;
  }
  return { listPosts, createPost, toggleLike, addComment };
}