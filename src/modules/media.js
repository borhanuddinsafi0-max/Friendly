export function createMediaModule(supabase) {
  async function uploadImage(file, folder="posts") {
    if (!file || !file.type?.startsWith("image/")) throw new Error("Choose an image file.");
    if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Use JPG, PNG or WebP.");
    if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
    const {data:{user},error:authError}=await supabase.auth.getUser();
    if(authError)throw authError;if(!user)throw new Error("Please sign in first.");
    const bitmap=await createImageBitmap(file);
    const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext("2d");ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.82));
    if(!blob)throw new Error("Image compression failed.");
    if(blob.size>3*1024*1024)throw new Error("Compressed image is still too large. Choose a smaller photo.");
    const path=user.id+"/"+folder+"/"+Date.now()+"-"+crypto.randomUUID()+".webp";
    const {error}=await supabase.storage.from("friendly-media").upload(path,blob,{contentType:"image/webp",upsert:false,cacheControl:"31536000"});
    if(error)throw error;
    const {data}=supabase.storage.from("friendly-media").getPublicUrl(path);
    return data.publicUrl;
  }
  return {uploadImage};
}