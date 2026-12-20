const MAX_EDGE = 1600;

// True when every pixel is nearly the same colour. The margin allows for JPEG noise.
function isBlank(bitmap: ImageBitmap): boolean {
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 4; i < data.length; i++) {
    if (Math.abs(data[i] - data[i % 4]) > 10) return false;
  }
  return true;
}

// Phone screenshots can be 3-8 MB; shrinking client-side keeps uploads fast and under the API limit.
// Returns null for a blank image: the model invents a scam message when it is shown a plain colour.
export async function shrinkImage(file: File): Promise<File | null> {
  const bitmap = await createImageBitmap(file);
  if (isBlank(bitmap)) {
    bitmap.close();
    return null;
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob ? new File([blob], "screenshot.jpg", { type: "image/jpeg" }) : file;
}
