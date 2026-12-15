
import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();

    if (!title) {
      return NextResponse.json(
        { error: "عنوان الطلب مطلوب." },
        { status: 400 }
      );
    }

    const workbook = new ExcelJS.Workbook();

    workbook.creator = "MohamedOS";
    workbook.created = new Date();
    workbook.modified = new Date();

    // إعادة حساب المعادلات عند فتح الملف في Excel
    workbook.calcProperties = {
      fullCalcOnLoad: true,
    };

    const sheet = workbook.addWorksheet("خطة التنفيذ", {
      views: [{ rightToLeft: true, showGridLines: false }],
    });

    sheet.columns = [
      { header: "رقم", key: "number", width: 12 },
      { header: "مرحلة التنفيذ", key: "task", width: 65 },
      { header: "الحالة", key: "status", width: 22 },
      { header: "ملاحظات", key: "notes", width: 35 },
    ];

    // العنوان الرئيسي
    sheet.mergeCells("A1:D1");
    sheet.getCell("A1").value = "MohamedOS - مركز تنفيذ الأعمال";
    sheet.getRow(1).height = 34;

    // بيانات الطلب
    sheet.mergeCells("A3:D3");
    sheet.getCell("A3").value = "بيانات الطلب";

    sheet.getCell("A4").value = "عنوان الطلب";
    sheet.mergeCells("B4:D4");
    sheet.getCell("B4").value = title;

    sheet.getCell("A5").value = "تفاصيل الطلب";
    sheet.mergeCells("B5:D5");
    sheet.getCell("B5").value =
      description || "لا توجد تفاصيل إضافية.";

    sheet.getCell("A6").value = "تاريخ الإنشاء";
    sheet.mergeCells("B6:D6");
    sheet.getCell("B6").value = new Date().toLocaleString("ar-EG");

    // تحديد خطة التنفيذ
    const text = `${title} ${description}`.toLowerCase();

    let tasks: string[];

    if (
      text.includes("ملعب") ||
      text.includes("كرة قدم") ||
      text.includes("football")
    ) {
      tasks = [
        "تحديد مساحة الملعب والأبعاد المطلوبة.",
        "فحص الموقع وتسوية الأرضية.",
        "اختيار النجيل وتجهيز نظام التصريف.",
        "تحديد أماكن المرميين وخطوط الملعب.",
        "تجهيز الإضاءة ومناطق اللاعبين.",
        "فحص الأرضية وسلامة التجهيزات.",
        "إعداد قائمة الملاحظات والتكاليف.",
      ];
    } else {
      tasks = [
        "تحليل الطلب وتحديد الهدف.",
        "جمع المعلومات والموارد المطلوبة.",
        "تقسيم المهمة إلى مراحل تنفيذ.",
        "تحديد الأولويات والجدول الزمني.",
        "تنفيذ الأعمال وتسجيل الملاحظات.",
        "مراجعة النتائج وتصحيح الأخطاء.",
        "تجهيز المخرجات النهائية للتسليم.",
      ];
    }

    // عنوان خطة العمل
    sheet.mergeCells("A8:D8");
    sheet.getCell("A8").value = "خطة العمل المقترحة";

    // رؤوس الأعمدة
    sheet.getRow(9).values = [
      "رقم",
      "مرحلة التنفيذ",
      "الحالة",
      "ملاحظات",
    ];

    // إضافة المهام وقوائم اختيار الحالة
    tasks.forEach((task, index) => {
      const rowNumber = 10 + index;

      sheet.getRow(rowNumber).values = [
        index + 1,
        task,
        "لم يبدأ",
        "",
      ];

      sheet.getCell(`C${rowNumber}`).dataValidation = {
        type: "list",
        allowBlank: false,
        formulae: ['"لم يبدأ,قيد التنفيذ,مكتمل,متوقف"'],
        showErrorMessage: true,
        errorTitle: "حالة غير صحيحة",
        error: "اختر حالة من القائمة.",
        showInputMessage: true,
        promptTitle: "حالة المهمة",
        prompt: "اختر حالة التنفيذ المناسبة.",
      };
    });

    const lastTaskRow = 9 + tasks.length;

    // ملخص الإنجاز
    const summaryStart = lastTaskRow + 2;

    sheet.mergeCells(`A${summaryStart}:D${summaryStart}`);
    sheet.getCell(`A${summaryStart}`).value = "ملخص الإنجاز";

    const completedRow = summaryStart + 1;
    const totalRow = summaryStart + 2;
    const percentageRow = summaryStart + 3;

    sheet.getCell(`A${completedRow}`).value = "المهام المكتملة";
    sheet.getCell(`B${completedRow}`).value = {
      formula: `COUNTIF(C10:C${lastTaskRow},"مكتمل")`,
    };

    sheet.getCell(`C${completedRow}`).value = "إجمالي المهام";
    sheet.getCell(`D${completedRow}`).value = {
      formula: `COUNTA(A10:A${lastTaskRow})`,
    };

    sheet.getCell(`A${totalRow}`).value = "المهام غير المكتملة";
    sheet.getCell(`B${totalRow}`).value = {
      formula:
        `COUNTIF(C10:C${lastTaskRow},"لم يبدأ")+` +
        `COUNTIF(C10:C${lastTaskRow},"قيد التنفيذ")+` +
        `COUNTIF(C10:C${lastTaskRow},"متوقف")`,
    };

    sheet.getCell(`A${percentageRow}`).value = "نسبة الإنجاز";
    sheet.getCell(`B${percentageRow}`).value = {
      formula:
        `IFERROR(COUNTIF(C10:C${lastTaskRow},"مكتمل")/` +
        `COUNTA(A10:A${lastTaskRow}),0)`,
    };
    sheet.getCell(`B${percentageRow}`).numFmt = "0%";

    // تعليمات الاستخدام
    const instructionsRow = percentageRow + 2;

    sheet.mergeCells(`A${instructionsRow}:D${instructionsRow}`);
    sheet.getCell(`A${instructionsRow}`).value =
      "طريقة الاستخدام: غيّر حالة كل مهمة من القائمة المنسدلة، " +
      "واكتب ملاحظاتك في عمود الملاحظات. نسبة الإنجاز تتحدث تلقائيًا.";

    sheet.getRow(instructionsRow).height = 36;

    // تنسيق العنوان الرئيسي
    const titleCell = sheet.getCell("A1");

    titleCell.font = {
      name: "Arial",
      size: 16,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    titleCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF172554" },
    };

    titleCell.alignment = {
      horizontal: "center",
      vertical: "middle",
    };

    // تنسيق عناوين الأقسام
    [3, 8, summaryStart].forEach((rowNumber) => {
      const cell = sheet.getCell(`A${rowNumber}`);

      cell.font = {
        name: "Arial",
        bold: true,
        color: { argb: "FFFFFFFF" },
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E40AF" },
      };

      cell.alignment = {
        horizontal: "right",
        vertical: "middle",
      };

      sheet.getRow(rowNumber).height = 26;
    });

    // تنسيق رؤوس جدول المهام
    const headerRow = sheet.getRow(9);

    headerRow.height = 30;
    headerRow.font = {
      name: "Arial",
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };

    // تنسيق جميع الخلايا
    const lastRow = instructionsRow;

    for (let rowNumber = 1; rowNumber <= lastRow; rowNumber++) {
      const row = sheet.getRow(rowNumber);

      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = {
          ...cell.font,
          name: "Arial",
        };

        cell.alignment = {
          ...cell.alignment,
          horizontal: "right",
          vertical: "middle",
          readingOrder: "rtl",
          wrapText: true,
        };

        if (
          rowNumber !== 1 &&
          rowNumber !== 3 &&
          rowNumber !== 8 &&
          rowNumber !== 9 &&
          rowNumber !== summaryStart
        ) {
          cell.border = {
            top: { style: "thin", color: { argb: "FFD1D5DB" } },
            bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
            left: { style: "thin", color: { argb: "FFD1D5DB" } },
            right: { style: "thin", color: { argb: "FFD1D5DB" } },
          };
        }
      });

      if (rowNumber >= 10 && rowNumber <= lastTaskRow) {
        row.height = 32;
      }
    }

    // تنسيق نسبة الإنجاز
    sheet.getCell(`B${percentageRow}`).font = {
      name: "Arial",
      bold: true,
      size: 14,
      color: { argb: "FF15803D" },
    };

    // فلتر وتثبيت رؤوس الجدول
    sheet.autoFilter = {
      from: "A9",
      to: `D${lastTaskRow}`,
    };

    sheet.views = [
      {
        rightToLeft: true,
        showGridLines: false,
        state: "frozen",
        ySplit: 9,
      },
    ];

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="MohamedOS-Work-Plan.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Excel generation error:", error);

    return NextResponse.json(
      { error: "تعذر إنشاء ملف Excel." },
      { status: 500 }
    );
  }
}
