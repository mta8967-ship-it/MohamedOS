
"use client";

import { useEffect, useState } from "react";

type WorkOrder = {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
};

type CreatedFileResponse = {
  success?: boolean;
  id?: string;
  filename?: string;
  downloadUrl?: string;
  message?: string;
  error?: string;
};

const STORAGE_KEY = "mohamed-os-work-orders";

const statuses = [
  "جديد",
  "التخطيط",
  "قيد التنفيذ",
  "المراجعة",
  "مكتمل",
];

export default function WorkPage() {
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  // Word
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({});
  const [fileNames, setFileNames] = useState<Record<string, string>>({});
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState("");

  // Excel
  const [excelBusy, setExcelBusy] = useState(false);
  const [excelError, setExcelError] = useState("");

  // PDF
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setOrders(parsed);
      }
    } catch {
      console.error("تعذر تحميل طلبات العمل");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    }
  }, [orders, loaded]);

  function createOrder() {
    if (!title.trim()) return;

    const order: WorkOrder = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: title.trim(),
      description: description.trim(),
      status: "جديد",
      createdAt: new Date().toISOString(),
    };

    setOrders((previous) => [order, ...previous]);
    setTitle("");
    setDescription("");
    setSelected(order.id);
    setFileError("");
    setExcelError("");
    setPdfError("");
  }

  function updateStatus(id: string, status: string) {
    setOrders((previous) =>
      previous.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );
  }

  // إنشاء ملف Word - الوظيفة الأصلية
  async function createWorkFile(order: WorkOrder) {
    setFileBusy(true);
    setFileError("");

    try {
      const response = await fetch("/api/work/files", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: order.title,
          description: order.description,
        }),
      });

      const data = (await response.json()) as CreatedFileResponse;

      if (!response.ok || !data.success || !data.downloadUrl) {
        throw new Error(data.error || data.message || "فشل إنشاء الملف");
      }

      setFileUrls((previous) => ({
        ...previous,
        [order.id]: data.downloadUrl!,
      }));
      setFileNames((previous) => ({
        ...previous,
        [order.id]: data.filename || "MohamedOS-Work.docx",
      }));
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء إنشاء ملف Word"
      );
    } finally {
      setFileBusy(false);
    }
  }

  // إنشاء وتنزيل ملف Excel
  async function createExcelFile(order: WorkOrder) {
    setExcelBusy(true);
    setExcelError("");

    try {
      const response = await fetch("/api/work/excel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: order.title,
          description: order.description,
        }),
      });

      if (!response.ok) {
        let message = "تعذر إنشاء ملف Excel.";

        try {
          const data = (await response.json()) as {
            error?: string;
            message?: string;
          };

          message = data.error || data.message || message;
        } catch {
          // الاحتفاظ برسالة الخطأ الافتراضية
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const safeTitle = order.title.replace(/[\\/:*?"<>|]/g, "-");

      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `MohamedOS-${safeTitle}.xlsx`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      setExcelError(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء إنشاء ملف Excel"
      );
    } finally {
      setExcelBusy(false);
    }
  }

  // إنشاء وتنزيل ملف PDF
  async function createPdfFile(order: WorkOrder) {
    setPdfBusy(true);
    setPdfError("");

    try {
      const response = await fetch("/api/work/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: order.title,
          description: order.description,
        }),
      });

      if (!response.ok) {
        let message = "تعذر إنشاء ملف PDF.";

        try {
          const data = (await response.json()) as {
            error?: string;
            message?: string;
          };

          message = data.error || data.message || message;
        } catch {
          // الاحتفاظ برسالة الخطأ الافتراضية
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const safeTitle = order.title.replace(/[\\/:*?"<>|]/g, "-");

      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `MohamedOS-${safeTitle}.pdf`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      setPdfError(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء إنشاء ملف PDF"
      );
    } finally {
      setPdfBusy(false);
    }
  }

  const currentOrder = orders.find((order) => order.id === selected);

  const counts = statuses.map((status) => ({
    status,
    count: orders.filter((order) => order.status === status).length,
  }));

  if (!loaded) {
    return (
      <main className="mx-auto max-w-6xl p-6 text-gray-700 dark:text-gray-200">
        جاري تحميل مركز الأعمال...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 text-gray-900 dark:text-gray-100 md:p-8">
      <header>
        <p className="text-sm font-bold text-blue-500">
          MOHAMED OS / WORK CENTER
        </p>
        <h1 className="mt-2 text-3xl font-black">
          مركز تنفيذ الأعمال
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          استقبل طلباتك، تابع مراحل العمل، واجمع ملفات التسليم في مكان واحد.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {counts.map((item) => (
          <div
            key={item.status}
            className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
          >
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {item.status}
            </p>
            <p className="mt-2 text-2xl font-black">{item.count}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
        <h2 className="mb-4 text-xl font-bold">
          إنشاء طلب عمل جديد
        </h2>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-bold">
              عنوان الطلب
            </label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="مثال: تجهيز ملعب كرة قدم خلال يوم"
              className="w-full rounded-xl border border-gray-300 bg-transparent p-3 outline-none focus:border-blue-500 dark:border-gray-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              تفاصيل الطلب
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="اكتب تفاصيل المطلوب والنتيجة التي تريد استلامها..."
              rows={4}
              className="w-full rounded-xl border border-gray-300 bg-transparent p-3 outline-none focus:border-blue-500 dark:border-gray-600"
            />
          </div>

          <button
            type="button"
            onClick={createOrder}
            disabled={!title.trim()}
            className="rounded-xl bg-blue-600 px-6 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + إنشاء طلب العمل
          </button>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-xl font-bold">
            طلبات العمل
          </h2>

          {orders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500 dark:border-gray-600">
              لا توجد طلبات حتى الآن. أنشئ أول طلب لتبدأ.
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <button
                  type="button"
                  key={order.id}
                  onClick={() => {
                    setSelected(order.id);
                    setFileError("");
                    setExcelError("");
                    setPdfError("");
                  }}
                  className={`w-full rounded-xl border p-4 text-right transition ${
                    selected === order.id
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                      : "border-gray-200 hover:border-blue-400 dark:border-gray-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-bold">{order.title}</span>
                    <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs dark:bg-gray-700">
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    {new Date(order.createdAt).toLocaleString("ar-EG")}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-xl font-bold">
            تفاصيل الطلب
          </h2>

          {!currentOrder ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500 dark:border-gray-600">
              اختر طلبًا من القائمة لعرض تفاصيله.
            </p>
          ) : (
            <div className="space-y-4">
              <h3 className="text-lg font-bold">
                {currentOrder.title}
              </h3>

              <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600 dark:text-gray-300">
                {currentOrder.description || "لا توجد تفاصيل إضافية."}
              </p>

              <div>
                <label className="mb-2 block text-sm font-bold">
                  حالة التنفيذ
                </label>
                <select
                  value={currentOrder.status}
                  onChange={(event) =>
                    updateStatus(currentOrder.id, event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-300 bg-transparent p-3 dark:border-gray-600"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-900">
                <p className="font-bold">ملفات التسليم</p>

                <p className="mt-2 text-gray-500">
                  أنشئ مستند Word أو جدول Excel أو تقرير PDF يحتوي على بيانات طلب العمل وخطة أولية.
                </p>

                {/* Word */}
                <button
                  type="button"
                  onClick={() => createWorkFile(currentOrder)}
                  disabled={fileBusy}
                  className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {fileBusy ? "جاري إنشاء ملف Word..." : "إنشاء ملف Word"}
                </button>

                {fileError && (
                  <p className="mt-3 text-sm text-red-500">
                    {fileError}
                  </p>
                )}

                {fileUrls[currentOrder.id] && (
                  <a
                    href={fileUrls[currentOrder.id]}
                    download={fileNames[currentOrder.id] || "MohamedOS-Work.docx"}
                    className="mt-3 block rounded-xl border border-green-500 px-4 py-3 text-center font-bold text-green-600 transition hover:bg-green-50 dark:hover:bg-green-950/30"
                  >
                    تحميل ملف Word
                  </a>
                )}

                {/* Excel */}
                <button
                  type="button"
                  onClick={() => createExcelFile(currentOrder)}
                  disabled={excelBusy}
                  className="mt-3 w-full rounded-xl bg-green-600 px-4 py-3 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {excelBusy
                    ? "جاري إنشاء ملف Excel..."
                    : "إنشاء وتحميل ملف Excel"}
                </button>

                {excelError && (
                  <p className="mt-3 text-sm text-red-500">
                    {excelError}
                  </p>
                )}

                {/* PDF */}
                <button
                  type="button"
                  onClick={() => createPdfFile(currentOrder)}
                  disabled={pdfBusy}
                  className="mt-3 w-full rounded-xl bg-red-600 px-4 py-3 font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pdfBusy
                    ? "جاري إنشاء ملف PDF..."
                    : "إنشاء وتحميل ملف PDF"}
                </button>

                {pdfError && (
                  <p className="mt-3 text-sm text-red-500">
                    {pdfError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
