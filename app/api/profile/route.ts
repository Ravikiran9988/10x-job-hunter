import { NextResponse } from "next/server";
import { extractText, profileFromResume } from "@/lib/resume";
import { saveProfile } from "@/lib/db";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try { const form = await request.formData(); const file = form.get("resume"); if (!(file instanceof File)) throw new Error("Choose a resume file.");
    if (!/\.(pdf|docx)$/i.test(file.name)) throw new Error("Upload a PDF or DOCX resume.");
    const profile = await profileFromResume(await extractText(file)); saveProfile(profile); return NextResponse.json(profile);
  } catch (error) { return NextResponse.json({error:error instanceof Error ? error.message : "Could not read resume."}, {status:400}); }
}
