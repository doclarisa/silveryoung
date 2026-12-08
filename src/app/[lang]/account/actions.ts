"use server";

import { updateTag } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { MEMBERS_TAG, memberTag } from "@/lib/public-members";
import { PHOTO_BUCKET } from "@/lib/member-options";
import { dictionaryFor } from "@/i18n/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";

export type DeletePhotoState = { error: string | null };

/**
 * Deletes one of the signed-in member's own photos: the database record and the
 * stored image file. Row Level Security also only lets members delete their own.
 */
export async function deletePhoto(_prev: DeletePhotoState, formData: FormData): Promise<DeletePhotoState> {
  const locale = formData.get("locale");
  const e = dictionaryFor(isLocale(locale) ? locale : defaultLocale).account.deleteErrors;
  const user = await getCurrentUser();
  if (!user) return { error: e.signedOut };

  const photoId = formData.get("photoId");
  if (typeof photoId !== "string" || !photoId) return { error: e.generic };

  const supabase = await createClient();
  const { data: photo, error: findError } = await supabase
    .from("photos")
    .select("id, storage_path")
    .eq("id", photoId)
    .eq("profile_id", user.id)
    .maybeSingle();
  if (findError) {
    console.error("deletePhoto: lookup failed", findError);
    return { error: e.generic };
  }
  // Already gone (e.g. pressed twice): nothing left to do.
  if (!photo) {
    updateTag(MEMBERS_TAG);
    updateTag(memberTag(user.id));
    return { error: null };
  }

  // Remove the record first, so the photo disappears from the site straight away.
  const { error: deleteError } = await supabase
    .from("photos")
    .delete()
    .eq("id", photo.id)
    .eq("profile_id", user.id);
  if (deleteError) {
    console.error("deletePhoto: delete failed", deleteError);
    return { error: e.generic };
  }

  // Then the image file itself. Only the member's own folder is allowed.
  if (photo.storage_path.startsWith(`${user.id}/`)) {
    const { error: removeError } = await supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path]);
    // The record is already gone, so nobody else can open the file; just log it.
    if (removeError) console.error("deletePhoto: file removal failed", photo.storage_path, removeError);
  }

  // Refresh the homepage and the member's public page, and re-render My account.
  updateTag(MEMBERS_TAG);
  updateTag(memberTag(user.id));
  return { error: null };
}
