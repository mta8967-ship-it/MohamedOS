
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from "docx";

export type WorkRequest = {
  title: string;
  description: string;
};

export function getWorkPlan(
  title: string,
  description: string
): string[] {
  const text = `${title} ${description}`.toLowerCase();

  if (
    text.includes("ملعب") ||
    text.includes("كرة قدم") ||
    text.includes("football") ||
    text.includes("stadium")
  ) {
    return [
      "تحديد مساحة الملعب والأبعاد المطلوبة ونوع الاستخدام.",
      "فحص الموقع والتأكد من صلاحية الأرضية ومستوى التسوية.",
      "اختيار نوع النجيل وتجهيز طبقات الأرضية ونظام التصريف.",
      "تحديد أماكن المرميين وخطوط الملعب والأركان.",
      "تجهيز الإضاءة ومناطق اللاعبين والجمهور عند الحاجة.",
      "فحص أرضية الملعب وسلامة التجهيزات قبل الاستخدام.",
      "إعداد قائمة بالملاحظات والتكاليف والمواد المطلوبة.",
    ];
  }

  if (
    text.includes("تطبيق") ||
    text.includes("موقع") ||
    text.includes("برنامج") ||
    text.includes("app") ||
    text.includes("website") ||
    text.includes("software")
  ) {
    return [
      "تحديد فكرة المشروع والمستخدمين والنتيجة المطلوبة.",
      "كتابة قائمة الوظائف الأساسية وترتيبها حسب الأولوية.",
      "تصميم الواجهات وتجربة الاستخدام.",
      "اختيار التقنيات وقاعدة البيانات المناسبة.",
      "تنفيذ الوظائف وربط الواجهات بالبيانات.",
      "اختبار الوظائف وإصلاح الأخطاء.",
      "تجهيز النسخة النهائية والتوثيق وخطة التطوير.",
    ];
  }

  if (
    text.includes("دراسة") ||
    text.includes("بحث") ||
    text.includes("تقرير") ||
    text.includes("امتحان") ||
    text.includes("محاضرة") ||
    text.includes("مذاكرة") ||
    text.includes("study") ||
    text.includes("research") ||
    text.includes("exam")
  ) {
    return [
      "تحديد موضوع الدراسة والهدف والنتيجة المطلوبة.",
      "جمع المحاضرات والمراجع والمصادر المتاحة.",
      "تقسيم الموضوع إلى وحدات وعناوين رئيسية.",
      "شرح المفاهيم والمصطلحات الأساسية وتنظيم المعلومات.",
      "إعداد ملخصات وأسئلة تدريبية للمراجعة.",
      "مراجعة المحتوى والتأكد من دقة المعلومات.",
      "تجهيز التقرير أو المادة النهائية للتسليم.",
    ];
  }

  if (
    text.includes("مصنع") ||
    text.includes("جودة") ||
    text.includes("إنتاج") ||
    text.includes("مخزن") ||
    text.includes("تصنيع") ||
    text.includes("quality") ||
    text.includes("production") ||
    text.includes("warehouse") ||
    text.includes("manufacturing")
  ) {
    return [
      "تحديد نطاق العمل والمنتج أو العملية المستهدفة.",
      "جمع المواصفات والمستندات وسجلات التشغيل المتاحة.",
      "فحص الوضع الحالي وتحديد نقاط الخطر والمشكلات.",
      "وضع خطوات التنفيذ ومعايير القبول المطلوبة.",
      "تنفيذ الفحوصات والإجراءات وتسجيل النتائج.",
      "مراجعة النتائج وتحديد الإجراءات التصحيحية.",
      "إعداد تقرير نهائي بالتوصيات والملاحظات.",
    ];
  }

  if (
    text.includes("حفلة") ||
    text.includes("مناسبة") ||
    text.includes("حدث") ||
    text.includes("event")
  ) {
    return [
      "تحديد نوع المناسبة والموعد وعدد الحضور المتوقع.",
      "اختيار المكان وتجهيز قائمة الاحتياجات.",
      "تحديد الميزانية والموردين والمسؤوليات.",
      "إعداد جدول زمني للتجهيز والتنفيذ.",
      "تجهيز المكان والخدمات والمعدات المطلوبة.",
      "متابعة التنفيذ والتعامل مع أي مشكلات.",
      "مراجعة النتائج وإغلاق الأعمال بعد انتهاء المناسبة.",
    ];
  }

  return [
    "تحليل الطلب وفهم الهدف والنتيجة النهائية المطلوبة.",
    "تقسيم المهمة إلى مراحل وخطوات تنفيذ واضحة.",
    "تحديد الأدوات والموارد والأشخاص المطلوبين.",
    "تحديد الأولويات والجدول الزمني المتوقع.",
    "تنفيذ الخطوات وتسجيل التقدم والملاحظات.",
    "مراجعة النتائج ومطابقتها مع المطلوب.",
    "تجهيز المخرجات النهائية وتسليمها.",
  ];
}

function rtlRun(text: string, bold = false) {
  return new TextRun({
    text,
    bold,
    rightToLeft: true,
    font: "Arial",
  });
}

function rtlParagraph(
  text: string,
  options: {
    heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel];
    before?: number;
    after?: number;
  } = {}
) {
  return new Paragraph({
    text,
    heading: options.heading,
    bidirectional: true,
    alignment: AlignmentType.RIGHT,
    spacing: {
      before: options.before ?? 0,
      after: options.after ?? 160,
    },
    run: {
      rightToLeft: true,
      font: "Arial",
    },
  });
}

export async function createWorkDocument(request: WorkRequest) {
  const title = String(request.title || "").trim() || "مهمة جديدة";
  const description =
    String(request.description || "").trim() || "لا يوجد وصف إضافي.";

  const plan = getWorkPlan(title, description);

  const children = [
    new Paragraph({
      children: [
        new TextRun({
          text: "MohamedOS",
          bold: true,
          font: "Arial",
          size: 36,
        }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: "مركز تنفيذ الأعمال",
          rightToLeft: true,
          font: "Arial",
          size: 26,
        }),
      ],
      bidirectional: true,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    }),

    rtlParagraph("مستند خطة تنفيذ", {
      heading: HeadingLevel.HEADING_1,
      before: 200,
      after: 250,
    }),

    new Paragraph({
      children: [
        rtlRun("عنوان الطلب: ", true),
        rtlRun(title),
      ],
      bidirectional: true,
      alignment: AlignmentType.RIGHT,
      spacing: { after: 250 },
    }),

    rtlParagraph("تفاصيل الطلب", {
      heading: HeadingLevel.HEADING_2,
      before: 200,
      after: 120,
    }),

    rtlParagraph(description, { after: 300 }),

    rtlParagraph("خطة العمل المقترحة", {
      heading: HeadingLevel.HEADING_2,
      before: 200,
      after: 200,
    }),

    ...plan.map(
      (item, index) =>
        new Paragraph({
          children: [
            rtlRun(`${index + 1}. `, true),
            rtlRun(item),
          ],
          bidirectional: true,
          alignment: AlignmentType.RIGHT,
          spacing: { after: 180 },
        })
    ),

    rtlParagraph("المخرجات المطلوبة", {
      heading: HeadingLevel.HEADING_2,
      before: 300,
      after: 150,
    }),

    rtlParagraph(
      "يتم تحديد المخرجات النهائية وفق تفاصيل الطلب، ومراجعتها قبل اعتماد التسليم.",
      { after: 250 }
    ),

    rtlParagraph("ملاحظات واعتماد", {
      heading: HeadingLevel.HEADING_2,
      before: 200,
      after: 150,
    }),

    rtlParagraph(
      "هذه خطة أولية مقترحة تم إعدادها بناءً على عنوان الطلب ووصفه. يجب مراجعة الموارد والتكاليف والمواعيد والتحقق منها قبل التنفيذ.",
      { after: 300 }
    ),

    new Paragraph({
      children: [
        new TextRun({
          text: "تم إنشاء المستند بواسطة MohamedOS Work Center",
          rightToLeft: true,
          font: "Arial",
          size: 18,
        }),
      ],
      bidirectional: true,
      alignment: AlignmentType.CENTER,
      border: {
        top: {
          style: BorderStyle.SINGLE,
          size: 1,
          color: "B4C4D8",
          space: 8,
        },
      },
      spacing: { before: 300 },
    }),
  ];

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: "Arial",
            size: 24,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1000,
              right: 1000,
              bottom: 1000,
              left: 1000,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
