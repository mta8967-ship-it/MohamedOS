
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addActivity } from "../../../lib/activity";

type Member = {
  id: number;
  name: string;
  role: string;
  specialty: string;
  status: string;
  description: string;
};

type Project = {
  id: number;
  name: string;
};

type Task = {
  id: number;
  title: string;
  status: string;
  projectId: number | null;
  assignedTo?: number | null;
  description?: string;
  priority?: string;
  dueDate?: string;
};

const taskStatuses = ["قادم", "قيد التنفيذ", "مكتمل"];

function getMemberStatusStyle(status: string) {
  switch (status) {
    case "نشط":
      return "bg-emerald-50 text-emerald-700";
    case "مشغول":
      return "bg-amber-50 text-amber-700";
    case "متوقف":
      return "bg-rose-50 text-rose-700";
    default:
      return "bg-sky-50 text-sky-700";
  }
}

function getTaskStatusStyle(status: string) {
  switch (status) {
    case "مكتمل":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "قيد التنفيذ":
      return "border-blue-200 bg-blue-50 text-blue-700";
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
}

function getPriorityStyle(priority?: string) {
  switch (priority) {
    case "عاجلة":
      return "bg-rose-100 text-rose-700";
    case "عالية":
      return "bg-orange-100 text-orange-700";
    case "متوسطة":
      return "bg-amber-100 text-amber-700";
    case "منخفضة":
      return "bg-emerald-100 text-emerald-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function TeamTasksPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("الكل");

  const [editingDescription, setEditingDescription] = useState<number | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState("");

  useEffect(() => {
    try {
      const savedMembers = localStorage.getItem("mohamed-os-team");
      const savedProjects = localStorage.getItem("mohamed-os-projects");
      const savedTasks = localStorage.getItem("mohamed-os-tasks");

      if (savedMembers) {
        const parsed = JSON.parse(savedMembers);
        if (Array.isArray(parsed)) setMembers(parsed);
      }

      if (savedProjects) {
        const parsed = JSON.parse(savedProjects);
        if (Array.isArray(parsed)) setProjects(parsed);
      }

      if (savedTasks) {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) {
          setTasks(
            parsed.map((task) => ({
              ...task,
              description: task.description ?? "",
              priority: task.priority ?? "متوسطة",
              dueDate: task.dueDate ?? "",
            }))
          );
        }
      }
    } catch {
      console.error("تعذر تحميل بيانات الفريق");
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem("mohamed-os-tasks", JSON.stringify(tasks));
  }, [tasks, loaded]);

  function changeStatus(id: number, status: string) {
    const task = tasks.find((item) => item.id === id);

    if (!task || task.status === status) return;

    const oldStatus = task.status;

    setTasks((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );

    addActivity(
      "تغيير حالة مهمة",
      `تم تغيير حالة المهمة ${task.title} من ${oldStatus} إلى ${status}`,
      "task",
      id
    );
  }

  function saveDescription(id: number) {
    const task = tasks.find((item) => item.id === id);

    if (!task) return;

    const newDescription = descriptionDraft.trim();

    if ((task.description ?? "") !== newDescription) {
      setTasks((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, description: newDescription }
            : item
        )
      );

      addActivity(
        "تعديل وصف مهمة",
        `تم تعديل وصف المهمة ${task.title}`,
        "task",
        id
      );
    }

    setEditingDescription(null);
    setDescriptionDraft("");
  }

  if (!loaded) {
    return (
      <main dir="rtl" className="p-10 text-center">
        جاري تحميل البيانات...
      </main>
    );
  }

  const assignedTasks = tasks.filter((task) => task.assignedTo != null);

  const completed = assignedTasks.filter(
    (task) => task.status === "مكتمل"
  ).length;

  const inProgress = assignedTasks.filter(
    (task) => task.status === "قيد التنفيذ"
  ).length;

  const pending = assignedTasks.filter(
    (task) => task.status === "قادم"
  ).length;

  const unassignedMemberTasks = assignedTasks.filter(
    (task) => !members.some((member) => member.id === task.assignedTo)
  );

  const overdueTasks = assignedTasks.filter(
    (task) =>
      Boolean(task.dueDate) &&
      task.dueDate! < getTodayDate() &&
      task.status !== "مكتمل"
  );

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b bg-white px-5 py-5 md:px-8">
        <Link href="/team" className="text-sm font-bold text-slate-500">
          ← العودة إلى الفريق
        </Link>

        <h1 className="mt-3 text-2xl font-black">
          متابعة مهام الفريق
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          راقب التكليفات والوصف والأولويات ومواعيد التسليم لكل عضو.
        </p>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-5 md:p-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "إجمالي التكليفات", value: assignedTasks.length },
            { label: "مكتملة", value: completed },
            { label: "قيد التنفيذ", value: inProgress },
            { label: "قادمة", value: pending },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border bg-white p-4"
            >
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-black">{item.value}</p>
            </div>
          ))}
        </section>

        {overdueTasks.length > 0 && (
          <section className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="font-bold text-rose-800">
              ⚠️ يوجد {overdueTasks.length} تكليف متأخر عن موعد التسليم.
            </p>
            <p className="mt-1 text-sm text-rose-700">
              راجع المهام المتأخرة وتابعها مع الأعضاء المسؤولين.
            </p>
          </section>
        )}

        {unassignedMemberTasks.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-bold text-amber-800">
              تنبيه: توجد {unassignedMemberTasks.length} مهمة مسندة إلى عضو
              غير موجود حاليًا في قائمة الفريق.
            </p>
            <p className="mt-1 text-sm text-amber-700">
              راجع الأعضاء المحذوفين أو بيانات التكليفات.
            </p>
          </section>
        )}

        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">
                تكليفات الأعضاء
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                تابع كل عضو والمهام المسندة إليه.
              </p>
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border bg-white px-3 py-2 text-sm"
            >
              <option>الكل</option>
              <option>قادم</option>
              <option>قيد التنفيذ</option>
              <option>مكتمل</option>
            </select>
          </div>

          <div className="mt-5 space-y-6">
            {members.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-8 text-center">
                <p className="font-bold text-slate-600">
                  لا يوجد أعضاء في الفريق حتى الآن.
                </p>
                <Link
                  href="/team"
                  className="mt-3 inline-block text-sm font-bold text-blue-700"
                >
                  إضافة أعضاء للفريق
                </Link>
              </div>
            ) : (
              members.map((member) => {
                const allMemberTasks = assignedTasks.filter(
                  (task) => task.assignedTo === member.id
                );

                const memberTasks = allMemberTasks.filter(
                  (task) =>
                    filter === "الكل" || task.status === filter
                );

                const memberCompleted = allMemberTasks.filter(
                  (task) => task.status === "مكتمل"
                ).length;

                const memberInProgress = allMemberTasks.filter(
                  (task) => task.status === "قيد التنفيذ"
                ).length;

                const memberPending = allMemberTasks.filter(
                  (task) => task.status === "قادم"
                ).length;

                const memberTotal = allMemberTasks.length;

                const progress = memberTotal
                  ? (memberCompleted / memberTotal) * 100
                  : 0;

                return (
                  <article
                    key={member.id}
                    className="rounded-2xl border p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-extrabold">
                          {member.name}
                        </h3>

                        <p className="mt-1 text-xs text-blue-700">
                          {member.role}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {member.specialty}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-2 text-xs font-bold ${getMemberStatusStyle(member.status)}`}
                        >
                          {member.status}
                        </span>

                        <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">
                          {memberCompleted} / {memberTotal} مكتملة
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-amber-50 p-3 text-center">
                        <p className="text-xs text-amber-700">قادمة</p>
                        <p className="mt-1 text-xl font-black text-amber-800">
                          {memberPending}
                        </p>
                      </div>

                      <div className="rounded-xl bg-blue-50 p-3 text-center">
                        <p className="text-xs text-blue-700">
                          قيد التنفيذ
                        </p>
                        <p className="mt-1 text-xl font-black text-blue-800">
                          {memberInProgress}
                        </p>
                      </div>

                      <div className="rounded-xl bg-emerald-50 p-3 text-center">
                        <p className="text-xs text-emerald-700">
                          مكتملة
                        </p>
                        <p className="mt-1 text-xl font-black text-emerald-800">
                          {memberCompleted}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-2 flex justify-between text-xs text-slate-500">
                        <span>نسبة الإنجاز</span>
                        <span>{Math.round(progress)}%</span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-5 space-y-3">
                      {memberTasks.length === 0 ? (
                        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-400">
                          لا توجد تكليفات مطابقة لهذا الاختيار.
                        </p>
                      ) : (
                        memberTasks.map((task) => {
                          const project = projects.find(
                            (item) => item.id === task.projectId
                          );

                          const isOverdue =
                            Boolean(task.dueDate) &&
                            task.dueDate! < getTodayDate() &&
                            task.status !== "مكتمل";

                          return (
                            <div
                              key={task.id}
                              className="rounded-xl bg-slate-50 p-4"
                            >
                              <div className="flex flex-wrap items-center gap-3">
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold">{task.title}</p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    المشروع: {project?.name ?? "مشروع محذوف"}
                                  </p>
                                </div>

                                <select
                                  value={task.status}
                                  onChange={(e) =>
                                    changeStatus(task.id, e.target.value)
                                  }
                                  className={`rounded-lg border px-3 py-2 text-xs font-bold ${getTaskStatusStyle(task.status)}`}
                                >
                                  {taskStatuses.map((status) => (
                                    <option key={status} value={status}>
                                      {status}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="mt-3 flex flex-wrap gap-2">
                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-bold ${getPriorityStyle(task.priority)}`}
                                >
                                  الأولوية: {task.priority ?? "متوسطة"}
                                </span>

                                {task.dueDate ? (
                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                                      isOverdue
                                        ? "bg-rose-100 text-rose-700"
                                        : "bg-slate-200 text-slate-700"
                                    }`}
                                  >
                                    {isOverdue
                                      ? `متأخرة · ${task.dueDate}`
                                      : `التسليم: ${task.dueDate}`}
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-slate-200 px-3 py-1 text-xs text-slate-600">
                                    بدون موعد تسليم
                                  </span>
                                )}
                              </div>

                              <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                                <p className="mb-2 text-xs font-bold text-slate-500">
                                  وصف المهمة
                                </p>

                                {editingDescription === task.id ? (
                                  <div className="space-y-2">
                                    <textarea
                                      value={descriptionDraft}
                                      onChange={(e) =>
                                        setDescriptionDraft(e.target.value)
                                      }
                                      rows={3}
                                      placeholder="اكتب تفاصيل المهمة والمطلوب تنفيذه..."
                                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                                    />

                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() => saveDescription(task.id)}
                                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                                      >
                                        حفظ الوصف
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingDescription(null);
                                          setDescriptionDraft("");
                                        }}
                                        className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-bold"
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <p className="whitespace-pre-wrap text-sm text-slate-700">
                                      {task.description?.trim() ||
                                        "لم تتم إضافة وصف لهذه المهمة بعد."}
                                    </p>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingDescription(task.id);
                                        setDescriptionDraft(
                                          task.description ?? ""
                                        );
                                      }}
                                      className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"
                                    >
                                      {task.description?.trim()
                                        ? "تعديل الوصف"
                                        : "إضافة وصف"}
                                    </button>
                                  </div>
                                )}
                              </div>

                              {task.projectId != null && (
                                <Link
                                  href={`/projects/${task.projectId}`}
                                  className="mt-3 inline-block text-xs font-bold text-blue-700 hover:underline"
                                >
                                  فتح المشروع ←
                                </Link>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · متابعة الفريق والأوصاف · الإصدار 1.2
        </footer>
      </div>
    </main>
  );
}
