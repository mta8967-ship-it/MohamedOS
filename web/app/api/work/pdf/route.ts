
import { NextRequest, NextResponse } from "next/server";
import { getWorkPlan } from "@/lib/work-documents";
import path from "node:path";

const pdfMake = require("pdfmake-rtl");

// تحميل الخطوط من المسارات الفعلية داخل node_modules
const cairoFontsPath = path.join(
  process.cwd(),
  "node_modules",
  "pdfmake-rtl",
  "fonts",
  "Cairo"
);

pdfMake.addFonts({
  Cairo: {
    normal: path.join(cairoFontsPath, "Cairo-Regular.ttf"),
    bold: path.join(cairoFontsPath, "Cairo-Bold.ttf"),
    italics: path.join(cairoFontsPath, "Cairo-Regular.ttf"),
    bolditalics: path.join(cairoFontsPath, "Cairo-Bold.ttf"),
  },
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const title =
      String(body.title || "").trim() || "مهمة جديدة";

    const description =
      String(body.description || "").trim() ||
      "لا توجد تفاصيل إضافية.";

    const plan = getWorkPlan(title, description);

    const today = new Date().toLocaleString("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const taskRows = plan.map((item, index) => [
      {
        text: String(index + 1),
        alignment: "center",
      },
      {
        text: item,
        alignment: "right",
      },
      {
        text: "لم يبدأ",
        alignment: "center",
      },
      {
        text: "—",
        alignment: "center",
      },
    ]);

    const totalTasks = plan.length;
    const completedTasks = 0;
    const remainingTasks = totalTasks - completedTasks;

    const completionPercentage =
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;

    const documentDefinition = {
      rtl: true,
      pageSize: "A4",
      pageOrientation: "portrait",
      pageMargins: [40, 65, 40, 65],

      defaultStyle: {
        font: "Cairo",
        fontSize: 10,
        alignment: "right",
        lineHeight: 1.5,
      },

      styles: {
        brand: {
          fontSize: 23,
          bold: true,
          color: "#17365D",
          alignment: "center",
        },

        subtitle: {
          fontSize: 15,
          bold: true,
          color: "#365F91",
          alignment: "center",
        },

        sectionTitle: {
          fontSize: 13,
          bold: true,
          color: "#17365D",
          margin: [0, 14, 0, 7],
        },

        tableHeader: {
          bold: true,
          color: "#FFFFFF",
          fillColor: "#24476B",
          alignment: "center",
          fontSize: 9,
        },

        smallText: {
          fontSize: 9,
          color: "#666666",
        },
      },

      header: () => ({
        text: "MohamedOS | Work Center",
        alignment: "center",
        color: "#8091A5",
        fontSize: 8,
        margin: [0, 22, 0, 0],
      }),

      footer: (currentPage: number, pageCount: number) => ({
        columns: [
          {
            text: "MohamedOS - مركز تنفيذ الأعمال",
            alignment: "right",
            fontSize: 8,
            color: "#8091A5",
          },
          {
            text: `صفحة ${currentPage} من ${pageCount}`,
            alignment: "left",
            fontSize: 8,
            color: "#8091A5",
          },
        ],
        margin: [40, 20, 40, 0],
      }),

      content: [
        {
          text: "MohamedOS",
          style: "brand",
          margin: [0, 10, 0, 5],
        },

        {
          text: "مركز تنفيذ الأعمال",
          style: "subtitle",
          margin: [0, 0, 0, 4],
        },

        {
          text: "خطة تنفيذ ومتابعة الأعمال",
          alignment: "center",
          fontSize: 12,
          color: "#555555",
          margin: [0, 0, 0, 20],
        },

        {
          text: "بيانات الطلب",
          style: "sectionTitle",
        },

        {
          table: {
            widths: [100, "*"],
            body: [
              [
                {
                  text: "عنوان الطلب",
                  bold: true,
                  fillColor: "#EAF0F6",
                },
                {
                  text: title,
                },
              ],
              [
                {
                  text: "تاريخ الإنشاء",
                  bold: true,
                  fillColor: "#EAF0F6",
                },
                {
                  text: today,
                },
              ],
              [
                {
                  text: "الوصف",
                  bold: true,
                  fillColor: "#EAF0F6",
                },
                {
                  text: description,
                },
              ],
            ],
          },
          layout: {
            hLineColor: () => "#D5DEE8",
            vLineColor: () => "#D5DEE8",
            paddingLeft: () => 8,
            paddingRight: () => 8,
            paddingTop: () => 7,
            paddingBottom: () => 7,
          },
        },

        {
          text: "خطة العمل المقترحة",
          style: "sectionTitle",
        },

        {
          table: {
            headerRows: 1,
            widths: [30, "*", 65, 65],
            dontBreakRows: true,
            body: [
              [
                {
                  text: "رقم",
                  style: "tableHeader",
                },
                {
                  text: "مرحلة العمل",
                  style: "tableHeader",
                },
                {
                  text: "الحالة",
                  style: "tableHeader",
                },
                {
                  text: "ملاحظات",
                  style: "tableHeader",
                },
              ],
              ...taskRows,
            ],
          },
          layout: {
            hLineColor: () => "#D5DEE8",
            vLineColor: () => "#D5DEE8",
            paddingLeft: () => 6,
            paddingRight: () => 6,
            paddingTop: () => 7,
            paddingBottom: () => 7,
          },
        },

        {
          text: "ملخص التنفيذ",
          style: "sectionTitle",
        },

        {
          table: {
            widths: ["*", "*", "*", "*"],
            body: [
              [
                {
                  text: "إجمالي المراحل",
                  bold: true,
                  fillColor: "#EAF0F6",
                  alignment: "center",
                },
                {
                  text: "مكتمل",
                  bold: true,
                  fillColor: "#EAF0F6",
                  alignment: "center",
                },
                {
                  text: "متبقي",
                  bold: true,
                  fillColor: "#EAF0F6",
                  alignment: "center",
                },
                {
                  text: "نسبة الإنجاز",
                  bold: true,
                  fillColor: "#EAF0F6",
                  alignment: "center",
                },
              ],
              [
                {
                  text: String(totalTasks),
                  alignment: "center",
                },
                {
                  text: String(completedTasks),
                  alignment: "center",
                },
                {
                  text: String(remainingTasks),
                  alignment: "center",
                },
                {
                  text: `${completionPercentage}%`,
                  alignment: "center",
                },
              ],
            ],
          },
          layout: "lightHorizontalLines",
        },

        {
          text: "ملاحظات واعتماد",
          style: "sectionTitle",
        },

        {
          text:
            "هذه خطة أولية مقترحة بناءً على عنوان الطلب ووصفه. " +
            "يتم تحديث حالات التنفيذ والملاحظات وفق التقدم الفعلي في العمل.",
          style: "smallText",
          margin: [0, 0, 0, 20],
        },

        {
          text: "تم إنشاء هذا التقرير بواسطة MohamedOS Work Center",
          alignment: "center",
          color: "#8091A5",
          fontSize: 8,
          margin: [0, 15, 0, 0],
        },
      ],
    };

    const pdf = pdfMake.createPdf(documentDefinition);
    const buffer = await pdf.getBuffer();

    const safeFilename = title
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "-")
      .slice(0, 80);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          `attachment; filename="MohamedOS-Work-Plan.pdf"; filename*=UTF-8''${encodeURIComponent(
            safeFilename
          )}.pdf`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error);

    const errorMessage =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : String(error);

    return NextResponse.json(
      {
        success: false,
        error: `فشل إنشاء PDF: ${errorMessage}`,
      },
      { status: 500 }
    );
  }
}
