import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { createWorkDocument } from "../../../../lib/work-documents";


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();

    if (!title) {
      return NextResponse.json({ error: "عنوان المهمة مطلوب." }, { status: 400 });
    }

    if (title.length > 200 || description.length > 10000) {
      return NextResponse.json({ error: "حجم البيانات أكبر من المسموح." }, { status: 400 });
    }

    const buffer = await createWorkDocument({ title, description });
    const id = randomUUID();
    const safeTitle = title
      .normalize("NFKC")
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100) || "MohamedOS-Work";
    const filename = `${safeTitle}.docx`;
    const directory = path.join(process.cwd(), "storage", "work-files");

    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, `${id}.docx`), buffer);

    return NextResponse.json({
      success: true,
      id,
      filename,
      downloadUrl: `/api/work/files/${id}`,
      message: "تم إنشاء المستند بنجاح."
    });
  } catch (error) {
    console.error("Work document creation error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء إنشاء المستند." }, { status: 500 });
  }
}

