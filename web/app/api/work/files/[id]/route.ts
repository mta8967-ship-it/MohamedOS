import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";


export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return NextResponse.json(
        { error: "معرّف الملف غير صالح." },
        { status: 400 }
      );
    }

    const filePath = path.join(
      process.cwd(),
      "storage",
      "work-files",
      `${id}.docx`
    );

    const file = await readFile(filePath);

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": 'attachment; filename="MohamedOS-Work.docx"',
        "Cache-Control": "no-store"
      }
    });
  } catch {
    return NextResponse.json(
      { error: "الملف غير موجود أو تعذّر تنزيله." },
      { status: 404 }
    );
  }
}
