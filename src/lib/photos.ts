"use client";

import { createClient } from "./supabase/client";

// Phone photos are huge and carry hidden data, including the GPS spot where they were taken,
// which could reveal a seller's home. Redrawing the photo onto a canvas and saving a new JPEG
// shrinks it and throws all of that hidden data away.
export async function shrinkPhoto(file: File, maxSide = 1600): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("not-an-image");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82),
  );
  if (!blob) throw new Error("could-not-process");
  return blob;
}

// Uploads into the member's own folder and returns the stored path.
export async function uploadPhoto(userId: string, file: File): Promise<string> {
  const blob = await shrinkPhoto(file);
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await createClient()
    .storage.from("listing-photos")
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export async function deletePhotos(paths: string[]) {
  if (paths.length === 0) return;
  await createClient().storage.from("listing-photos").remove(paths);
}
