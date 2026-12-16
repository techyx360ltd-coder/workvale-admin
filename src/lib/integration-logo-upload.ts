import { signPlatformIntegrationLogoUpload } from "@/lib/api";

export type IntegrationLogoUploadResult = {
  url: string;
  publicId: string;
};

const LOGO_MAX_BYTES = 5 * 1024 * 1024;
const LOGO_MIME = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);

export function assertIntegrationLogoFile(file: File) {
  if (!LOGO_MIME.has(file.type.toLowerCase())) {
    throw new Error("Use a PNG, JPEG, or WebP image for the logo.");
  }
  if (file.size > LOGO_MAX_BYTES) {
    throw new Error("Logo must be 5MB or smaller.");
  }
}

export async function uploadPlatformIntegrationLogo(
  file: File,
): Promise<IntegrationLogoUploadResult> {
  assertIntegrationLogoFile(file);

  const signed = await signPlatformIntegrationLogoUpload();
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    signed.cloudName,
  )}/${encodeURIComponent(signed.resourceType || "image")}/upload`;

  const response = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  const data = (await response.json().catch(() => null)) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !data?.secure_url || !data.public_id) {
    throw new Error(
      data?.error?.message || "Cloudinary rejected the upload. Try again.",
    );
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
  };
}
