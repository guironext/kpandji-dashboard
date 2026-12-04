import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

async function uploadImage(file: File): Promise<string> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("L'image ne doit pas dépasser 10 Mo");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Le fichier doit être une image");
  }

  const timestamp = Date.now();
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  if (process.env.NODE_ENV === "production") {
    const blob = await put(`fiche-reception/${timestamp}_${sanitizedName}`, file, { access: "public" });
    return blob.url;
  }

  const dir = join(process.cwd(), "public", "externes", "fiche-reception");
  await mkdir(dir, { recursive: true });
  const filename = `${timestamp}_${sanitizedName}`;
  await writeFile(join(dir, filename), Buffer.from(await file.arrayBuffer()));
  return `/externes/fiche-reception/${filename}`;
}

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: "Connexion requise" }, { status: 401 });
    }

    const formData = await request.formData();
    const image = formData.get("image");
    if (!(image instanceof File) || image.size === 0) {
      return NextResponse.json({ success: false, error: "Une image est requise" }, { status: 400 });
    }

    const url = await uploadImage(image);
    return NextResponse.json({ success: true, url });
  } catch (error) {
    console.error("API fiche-reception photo POST error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Enregistrement impossible" },
      { status: 500 },
    );
  }
}
