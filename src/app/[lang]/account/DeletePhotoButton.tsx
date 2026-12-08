"use client";

import { useActionState, useState } from "react";
import { buttonClasses } from "@/components/ButtonLink";
import type { Dictionary } from "@/i18n/dictionaries";
import { deletePhoto, type DeletePhotoState } from "./actions";

type Text = Pick<Dictionary["account"], "deletePhoto" | "deleteConfirm" | "deleteYes" | "deleteCancel" | "deleting">;

/** "Delete photo", then a clear "Are you sure?" step before anything is removed. */
export function DeletePhotoButton({ photoId, locale, t }: { photoId: string; locale: string; t: Text }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<DeletePhotoState, FormData>(deletePhoto, { error: null });

  if (!confirming) {
    return (
      <div className="mt-4">
        <button type="button" onClick={() => setConfirming(true)} className={buttonClasses("secondary", "w-full")}>
          {t.deletePhoto}
        </button>
        {state.error && (
          <p role="alert" className="mt-2 font-semibold text-red-700">
            {state.error}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 rounded-xl bg-silver-100 p-4">
      <input type="hidden" name="photoId" value={photoId} />
      <input type="hidden" name="locale" value={locale} />
      <p className="font-semibold">{t.deleteConfirm}</p>
      <div className="mt-3 grid gap-3">
        <button type="submit" disabled={pending} className={buttonClasses("primary", "w-full")}>
          {pending ? t.deleting : t.deleteYes}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className={buttonClasses("secondary", "w-full")}
        >
          {t.deleteCancel}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="mt-2 font-semibold text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
