"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Uploads photos to the public `photos` bucket, compressing client-side
 * (canvas resize) so pages stay fast on slow 4G — NFR: Performance.
 */
export default function PhotoUploader({
  photos,
  onChange,
  max = 6,
}: {
  photos: string[];
  onChange: (urls: string[]) => void;
  max?: number;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function compress(file: File): Promise<Blob> {
    const img = document.createElement("img");
    const url = URL.createObjectURL(file);
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = url;
    });
    const MAX = 1200;
    const scale = Math.min(1, MAX / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    return new Promise((res) =>
      canvas.toBlob((b) => res(b ?? file), "image/webp", 0.8)
    );
  }

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const next = [...photos];
    for (const file of Array.from(files)) {
      if (next.length >= max) break;
      try {
        const blob = await compress(file);
        const path = `${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage
          .from("photos")
          .upload(path, blob, { contentType: "image/webp" });
        if (error) throw error;
        const { data } = supabase.storage.from("photos").getPublicUrl(path);
        next.push(data.publicUrl);
      } catch {
        setError("Upload failed — check your connection and login.");
      }
    }
    onChange(next);
    setBusy(false);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photos.map((url, i) => (
          <div key={url} className="relative h-20 w-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              className="h-full w-full rounded-lg border border-stone-200 object-cover"
            />
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white"
            >
              ×
            </button>
          </div>
        ))}
        {photos.length < max && (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 text-stone-400 hover:border-amber-400">
            <span className="text-xl">{busy ? "…" : "+"}</span>
            <span className="text-[10px]">{busy ? "Uploading" : "Add photo"}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={busy}
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
