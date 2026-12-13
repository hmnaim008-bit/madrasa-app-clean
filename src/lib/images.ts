const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 150 * 1024;
const MAX_DIMENSION = 150;

/** Convert a phone photo/logo to a small JPEG before any upload or database save. */
export async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("শুধু ছবির ফাইল নির্বাচন করুন");
  if (file.size > MAX_SOURCE_BYTES) throw new Error("ছবির আকার ৮ মেগাবাইটের মধ্যে হতে হবে");

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("ছবিটি পড়া যায়নি"));
      img.src = objectUrl;
    });
    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ছবিটি প্রস্তুত করা যায়নি");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let result: Blob | null = null;
    for (const quality of [0.82, 0.7, 0.55]) {
      result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (result && result.size <= MAX_OUTPUT_BYTES) return result;
    }
    throw new Error("ছবিটি ১৫০ কিলোবাইটের মধ্যে ছোট করা যায়নি");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("ছবিটি পড়া যায়নি"));
    reader.readAsDataURL(blob);
  });
}
