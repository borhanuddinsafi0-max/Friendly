export function createFeedModule(supabase) {
  async function listPosts({ limit = 30, followingOnly = false } = {}) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Please sign in first.");
    let query = supabase.from("posts").select("id, user_id, caption, image_url, created_at").eq("visibility", "public");
    if (followingOnly) {
      const { data: edges, error: followError } = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
      if (followError) throw followError;
      const followedIds = [...new Set([user.id, ...(edges || []).map(edge => edge.following_id)])];
      query = query.in("user_id", followedIds);
    }
    const { data: posts, error } = await query.order("created_at", { ascending: false }).limit(limit);
    if (error) throw error;
    const rows = posts ?? [];
    if (!rows.length) return [];
    const postIds = rows.map(post => post.id);
    const userIds = [...new Set(rows.map(post => post.user_id))];
    const [profilesResult, likesResult, commentsResult] = await Promise.all([
      supabase.from("profiles").select("id, username, avatar_url").in("id", userIds),
      supabase.from("post_likes").select("post_id, user_id").in("post_id", postIds),
      supabase.from("post_comments").select("post_id").in("post_id", postIds)
    ]);
    if (profilesResult.error) throw profilesResult.error;
    if (likesResult.error) throw likesResult.error;
    if (commentsResult.error) throw commentsResult.error;
    const profiles = new Map((profilesResult.data ?? []).map(row => [row.id, row]));
    const likes = likesResult.data ?? [];
    const comments = commentsResult.data ?? [];
    return rows.map(post => ({
      ...post,
      profiles: profiles.get(post.user_id) ?? null,
      like_count: likes.filter(like => like.post_id === post.id).length,
      comment_count: comments.filter(comment => comment.post_id === post.id).length,
      liked_by_me: Boolean(user && likes.some(like => like.post_id === post.id && like.user_id === user.id))
    }));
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

  async function listComments(postId, { limit = 20 } = {}) {
    const { data: comments, error } = await supabase.from("post_comments")
      .select("id, post_id, user_id, body, created_at")
      .eq("post_id", postId).order("created_at", { ascending: true }).limit(limit);
    if (error) throw error;
    const rows = comments ?? [];
    if (!rows.length) return [];
    const ids = [...new Set(rows.map(row => row.user_id))];
    const { data: profiles, error: profileError } = await supabase.from("profiles")
      .select("id, username, avatar_url").in("id", ids);
    if (profileError) throw profileError;
    const byId = new Map((profiles ?? []).map(profile => [profile.id, profile]));
    return rows.map(row => ({ ...row, profile: byId.get(row.user_id) ?? null }));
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

  return { listPosts, createPost, toggleLike, listComments, addComment };
}