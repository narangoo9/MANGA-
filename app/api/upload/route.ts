import { NextRequest } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { requireAdmin, AuthError } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/response";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(req: NextRequest) {
  // Admin-only
  try {
    requireAdmin(req);
  } catch (e) {
    if (e instanceof AuthError) return errorResponse(e.message, e.statusCode);
    return errorResponse("Server error", 500);
  }

  // Parse multipart form
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return errorResponse("Invalid form data", 400);
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return errorResponse("No image file provided", 400);
  }

  // Validate type & size (5 MB max)
  if (!file.type.startsWith("image/")) {
    return errorResponse("Only image files are allowed", 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    return errorResponse("File size must be under 5 MB", 400);
  }

  // Convert File to Buffer
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Upload to Cloudinary
  try {
    const result = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "mangavault/covers",
            resource_type: "image",
            transformation: [
              { width: 800, height: 1200, crop: "limit" },
              { quality: "auto", fetch_format: "auto" },
            ],
          },
          (error, res) => {
            if (error || !res) reject(error ?? new Error("Upload failed"));
            else resolve(res as { secure_url: string; public_id: string });
          }
        );
        stream.end(buffer);
      }
    );

    return successResponse(
      { url: result.secure_url, publicId: result.public_id },
      "Image uploaded successfully"
    );
  } catch (err) {
    console.error("[Cloudinary upload error]", err);
    return errorResponse("Image upload failed. Check Cloudinary credentials.", 500);
  }
}
