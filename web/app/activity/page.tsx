
"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  readActivities,
  clearActivities,
  ACTIVITY_UPDATED_EVENT,
} from "../../lib/activity";

export default function ActivityPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filter, setFilter] = useState("all");

  function refreshActivities() {
    setActivities(readActivities());
  }

  useEffect(() => {
    function syncActivities() {
      setActivities(readActivities());
    }

    // تحميل السجل عند فتح الصفحة
    syncActivities();

    // تحديث فوري عند تسجيل نشاط جديد داخل التطبيق
    window.addEventListener(ACTIVITY_UPDATED_EVENT, syncActivities);

    // تحديث عند تغيير البيانات من تبويب آخر
    window.addEventListener("storage", syncActivities);

    // تحديث عند الرجوع إلى الصفحة
    window.addEventListener("focus", syncActivities);

    // تحديث عند العودة إلى التبويب
    document.addEventListener("visibilitychange", syncActivities);

    return () => {
      window.removeEventListener(ACTIVITY_UPDATED_EVENT, syncActivities);
      window.removeEventListener("storage", syncActivities);
      window.removeEventListener("focus", syncActivities);
      document.removeEventListener("visibilitychange", syncActivities);
    };
  }, []);

  function handleClear() {
    if (!window.confirm("هل تريد حذف سجل النشاطات بالكامل؟")) return;

    clearActivities();
    refreshActivities();
  }

  const filteredActivities =
    filter === "all"
      ? activities
      : activities.filter((item) => item.entityType === filter);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("ar-EG");
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-2 text-3xl font-bold">سجل النشاطات</h1>

        <p className="mb-6 text-slate-400">
          هنا هتلاقي العمليات اللي اتنفذت داخل Mohamed OS.
        </p>

        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={refreshActivities}
            className="rounded-lg bg-blue-600 px-4 py-2 hover:bg-blue-700"
          >
            تحديث
          </button>

          <button
            onClick={handleClear}
            className="rounded-lg bg-red-700 px-4 py-2 hover:bg-red-800"
          >
            مسح السجل
          </button>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { value: "all", label: "الكل" },
            { value: "task", label: "المهام" },
            { value: "project", label: "المشاريع" },
            { value: "team", label: "الفريق" },
            { value: "system", label: "النظام" },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-4 py-2 ${
                filter === item.value
                  ? "bg-blue-600"
                  : "bg-slate-800 hover:bg-slate-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mb-4 rounded-xl bg-slate-900 p-4">
          إجمالي النشاطات: {activities.length}
        </div>

        {filteredActivities.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
            لا توجد نشاطات مسجلة حتى الآن.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActivities.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-blue-400">
                    {item.action}
                  </h2>

                  <span className="text-sm text-slate-500">
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <p className="text-slate-300">{item.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
