import { AVATAR_MAX_BYTES, AVATAR_PIXELS } from "@/features/profile/about";

const QUALITIES = [0.86, 0.72, 0.55, 0.4];

/**
 * Cuts the middle square out of a picture and scales it down, in the browser.
 * Drawing it again also leaves behind what the camera wrote into the file, such
 * as where it was taken. Null when this isn't a picture the browser can read.
 */
export async function shrinkPicture(file: Blob): Promise<Blob | null> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!picture) return null;
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_PIXELS;
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency, so see-through parts take the page's own colour.
  context.fillStyle = getComputedStyle(document.body).backgroundColor;
  context.fillRect(0, 0, AVATAR_PIXELS, AVATAR_PIXELS);
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, AVATAR_PIXELS, AVATAR_PIXELS);
  picture.close();
  for (const quality of QUALITIES) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= AVATAR_MAX_BYTES) return blob;
  }
  return null;
}
