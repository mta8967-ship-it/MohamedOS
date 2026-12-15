
"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { addActivity } from "../../../lib/activity";

type Project = {
  id: number;
  name: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  progress: number;
};

type Member = {
  id: number;
  name: string;
  role: string;
  specialty: string;
  status: string;
  description: string;
};

type Task = {
  id: number;
  title: string;
  description?: string;
  category: string;
  status: string;
  projectId: number | null;
  assignedTo?: number | null;
  priority?: string;
  dueDate?: string;
};

const PRIORITIES = ["عاجلة", "عالية", "متوسطة", "منخفضة"];

const inputStyle =
  "w-full rounded-xl border border-slate-700 bg-[#0b1527] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500";

const labelStyle = "mb-2 block text-sm font-bold text-slate-300";

function priorityStyle(priority?: string) {
  switch (priority) {
    case "عاجلة":
      return "bg-rose-500/15 text-rose-400";
    case "عالية":
      return "bg-orange-500/15 text-orange-400";
    case "متوسطة":
      return "bg-amber-500/15 text-amber-400";
    case "منخفضة":
      return "bg-emerald-500/15 text-emerald-400";
    default:
      return "bg-slate-700 text-slate-300";
  }
}

function statusStyle(status: string) {
  if (status === "مكتمل") return "bg-emerald-500/15 text-emerald-400";
  if (status === "قيد التنفيذ") return "bg-blue-500/15 text-blue-400";
  return "bg-amber-500/15 text-amber-400";
}

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function ProjectDetailsContent() {
  const params = useParams();
  const projectId = Number(params.id);

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [newTask, setNewTask] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newAssignee, setNewAssignee] = useState("");
  const [newPriority, setNewPriority] = useState("متوسطة");
  const [newDueDate, setNewDueDate] = useState("");

  const [editingTask, setEditingTask] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingDescriptionTask, setEditingDescriptionTask] =
    useState<number | null>(null);
  const [editingDescription, setEditingDescription] = useState("");

  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem("mohamed-os-projects");
      const savedTasks = localStorage.getItem("mohamed-os-tasks");
      const savedMembers = localStorage.getItem("mohamed-os-team");

      if (savedProjects) {
        const parsed: unknown = JSON.parse(savedProjects);
        if (Array.isArray(parsed)) setProjects(parsed as Project[]);
      }

      if (savedTasks) {
        const parsed: unknown = JSON.parse(savedTasks);

        if (Array.isArray(parsed)) {
          setTasks(
            parsed.map((task: Task) => ({
              ...task,
              description: task.description ?? "",
              projectId: task.projectId ?? null,
              assignedTo: task.assignedTo ?? null,
              priority: task.priority ?? "متوسطة",
              dueDate: task.dueDate ?? "",
            }))
          );
        }
      }

      if (savedMembers) {
        const parsed: unknown = JSON.parse(savedMembers);
        if (Array.isArray(parsed)) setMembers(parsed as Member[]);
      }
    } catch {
      console.error("تعذر تحميل البيانات");
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem("mohamed-os-projects", JSON.stringify(projects));
    localStorage.setItem("mohamed-os-tasks", JSON.stringify(tasks));
  }, [projects, tasks, loaded]);

  const project = projects.find((item) => item.id === projectId);

  const projectTasks = tasks.filter(
    (task) => task.projectId === projectId
  );

  const completed = projectTasks.filter(
    (task) => task.status === "مكتمل"
  ).length;

  const active = projectTasks.filter(
    (task) => task.status === "قيد التنفيذ"
  ).length;

  const upcoming = projectTasks.filter(
    (task) => task.status === "قادم"
  ).length;

  const today = getTodayDate();

  function updateProject(changes: Partial<Project>) {
    setProjects((current) =>
      current.map((item) =>
        item.id === projectId ? { ...item, ...changes } : item
      )
    );
  }

  function addTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newTask.trim()) return;

    const taskId = Date.now();

    const task: Task = {
      id: taskId,
      title: newTask.trim(),
      description: newTaskDescription.trim(),
      category: "مهمة مشروع",
      status: "قادم",
      projectId,
      assignedTo: newAssignee ? Number(newAssignee) : null,
      priority: newPriority,
      dueDate: newDueDate,
    };

    setTasks((current) => [...current, task]);

    addActivity(
      "إضافة مهمة",
      `تمت إضافة المهمة ${task.title} إلى مشروع ${project?.name ?? ""}`,
      "task",
      taskId
    );

    setNewTask("");
    setNewTaskDescription("");
    setNewAssignee("");
    setNewPriority("متوسطة");
    setNewDueDate("");
  }

  function changeTaskStatus(id: number, status: string) {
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

  function assignTask(id: number, assignedTo: number | null) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.assignedTo === assignedTo) return;

    const member = members.find((item) => item.id === assignedTo);
    const memberName = member?.name ?? "بدون مسؤول";

    setTasks((current) =>
      current.map((item) =>
        item.id === id ? { ...item, assignedTo } : item
      )
    );

    addActivity(
      "تغيير مسؤول المهمة",
      `تم إسناد المهمة ${task.title} إلى ${memberName}`,
      "task",
      id
    );
  }

  function updateTaskDetails(
    id: number,
    changes: Partial<Task>,
    description: string
  ) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    setTasks((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...changes } : item
      )
    );

    addActivity(
      "تحديث بيانات المهمة",
      `تم تحديث ${description} للمهمة ${task.title}`,
      "task",
      id
    );
  }

  function saveTaskTitle(id: number) {
    if (!editingTitle.trim()) return;

    const task = tasks.find((item) => item.id === id);

    if (!task || task.title === editingTitle.trim()) {
      setEditingTask(null);
      setEditingTitle("");
      return;
    }

    setTasks((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, title: editingTitle.trim() }
          : item
      )
    );

    addActivity(
      "تعديل اسم المهمة",
      `تم تعديل اسم المهمة من ${task.title} إلى ${editingTitle.trim()}`,
      "task",
      id
    );

    setEditingTask(null);
    setEditingTitle("");
  }

  function saveTaskDescription(id: number) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    const newDescription = editingDescription.trim();
    const oldDescription = task.description ?? "";

    if (newDescription === oldDescription) {
      setEditingDescriptionTask(null);
      setEditingDescription("");
      return;
    }

    setTasks((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, description: newDescription }
          : item
      )
    );

    addActivity(
      "تعديل وصف المهمة",
      `تم تعديل وصف المهمة ${task.title}`,
      "task",
      id
    );

    setEditingDescriptionTask(null);
    setEditingDescription("");
  }

  function deleteTask(id: number) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    if (!window.confirm("هل تريد حذف هذه المهمة؟")) return;

    setTasks((current) =>
      current.filter((item) => item.id !== id)
    );

    addActivity(
      "حذف مهمة",
      `تم حذف المهمة ${task.title}`,
      "task",
      id
    );
  }

  if (!loaded) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-[#080f1e] p-10 text-center text-white"
      >
        جاري تحميل المشروع...
      </main>
    );
  }

  if (!project) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center bg-[#080f1e] p-8 text-center text-white"
      >
        <div className="mb-5 text-5xl">📁</div>
        <h1 className="text-2xl font-black">المشروع غير موجود</h1>
        <p className="mt-2 text-sm text-slate-400">
          ربما تم حذف المشروع أو أن الرابط غير صحيح.
        </p>
        <Link
          href="/projects"
          className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
        >
          العودة إلى المشاريع
        </Link>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#080f1e] text-white"
    >
      {/* رأس الصفحة */}
      <header className="border-b border-slate-700/60 bg-[#101b30] px-5 py-6 md:px-8">
        <div className="mx-auto max-w-[1400px]">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-400 transition hover:text-blue-300"
          >
            ← العودة إلى المشاريع
          </Link>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-400">
                  {project.category}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(project.status)}`}
                >
                  {project.status}
                </span>
              </div>

              <h1 className="text-3xl font-black md:text-4xl">
                {project.name}
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                تفاصيل المشروع وإدارة مهامه · Mohamed OS
              </p>
            </div>

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-3xl">
              🚀
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] space-y-7 p-5 md:p-8">
        {/* إحصائيات المشروع */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "إجمالي المهام",
              value: projectTasks.length,
              icon: "📋",
              color: "text-blue-400",
            },
            {
              label: "المهام المكتملة",
              value: completed,
              icon: "✅",
              color: "text-emerald-400",
            },
            {
              label: "قيد التنفيذ",
              value: active,
              icon: "⚙️",
              color: "text-sky-400",
            },
            {
              label: "المهام القادمة",
              value: upcoming,
              icon: "📌",
              color: "text-amber-400",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-[#17243a] to-[#111c30] p-5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-300">
                  {item.label}
                </p>
                <span className="text-2xl">{item.icon}</span>
              </div>
              <p className={`mt-4 text-3xl font-black ${item.color}`}>
                {String(item.value).padStart(2, "0")}
              </p>
            </div>
          ))}
        </section>

        {/* بيانات المشروع */}
        <section className="rounded-3xl border border-slate-700/60 bg-[#111d31] p-6 shadow-xl md:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-2xl">
              ⚙️
            </div>
            <div>
              <h2 className="text-xl font-black">بيانات المشروع</h2>
              <p className="mt-1 text-xs text-slate-400">
                يمكنك تعديل معلومات المشروع مباشرة.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={labelStyle}>اسم المشروع</label>
              <input
                value={project.name}
                onChange={(e) => updateProject({ name: e.target.value })}
                className={inputStyle}
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelStyle}>وصف المشروع</label>
              <textarea
                value={project.description}
                onChange={(e) =>
                  updateProject({ description: e.target.value })
                }
                rows={3}
                className={inputStyle}
              />
            </div>

            <div>
              <label className={labelStyle}>التصنيف</label>
              <select
                value={project.category}
                onChange={(e) =>
                  updateProject({ category: e.target.value })
                }
                className={inputStyle}
              >
                <option>تطوير الألعاب</option>
                <option>نظام شخصي</option>
                <option>مشروع شخصي</option>
                <option>العمل</option>
                <option>الدراسة</option>
                <option>البرمجة</option>
              </select>
            </div>

            <div>
              <label className={labelStyle}>أولوية المشروع</label>
              <select
                value={project.priority}
                onChange={(e) =>
                  updateProject({ priority: e.target.value })
                }
                className={inputStyle}
              >
                <option>عالية</option>
                <option>متوسطة</option>
                <option>منخفضة</option>
              </select>
            </div>

            <div>
              <label className={labelStyle}>حالة المشروع</label>
              <select
                value={project.status}
                onChange={(e) =>
                  updateProject({ status: e.target.value })
                }
                className={inputStyle}
              >
                <option>قيد التنفيذ</option>
                <option>متوقف</option>
                <option>مكتمل</option>
              </select>
            </div>

            <div>
              <label className={labelStyle}>نسبة الإنجاز</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={project.progress}
                  onChange={(e) =>
                    updateProject({ progress: Number(e.target.value) })
                  }
                  className="w-full accent-blue-500"
                />
                <span className="min-w-14 rounded-lg bg-blue-500/15 px-3 py-2 text-center text-sm font-black text-blue-400">
                  {project.progress}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-l from-blue-500 to-cyan-400 transition-all"
              style={{
                width: `${Math.min(100, Math.max(0, project.progress))}%`,
              }}
            />
          </div>
        </section>

        {/* إضافة مهمة */}
        <section className="rounded-3xl border border-slate-700/60 bg-[#111d31] p-6 shadow-xl md:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-2xl">
                ➕
              </div>
              <div>
                <h2 className="text-xl font-black">إضافة مهمة للمشروع</h2>
                <p className="mt-1 text-xs text-slate-400">
                  حدد تفاصيل المهمة والمسؤول عنها.
                </p>
              </div>
            </div>

            <Link
              href="/team"
              className="text-sm font-bold text-blue-400 hover:text-blue-300"
            >
              إدارة الفريق ←
            </Link>
          </div>

          <form onSubmit={addTask} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelStyle}>اسم المهمة</label>
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="اكتب اسم المهمة الجديدة..."
                required
                className={inputStyle}
              />
            </div>

            <div>
              <label className={labelStyle}>المسؤول عن المهمة</label>
              <select
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                className={inputStyle}
              >
                <option value="">بدون مسؤول</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} - {member.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className={labelStyle}>وصف المهمة</label>
              <textarea
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                rows={3}
                placeholder="اكتب تفاصيل المهمة والمطلوب تنفيذه..."
                className={inputStyle}
              />
            </div>

            <div>
              <label className={labelStyle}>أولوية المهمة</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                className={inputStyle}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelStyle}>تاريخ التسليم</label>
              <input
                type="date"
                value={newDueDate}
                min={today}
                onChange={(e) => setNewDueDate(e.target.value)}
                className={inputStyle}
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-6 py-4 font-black text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 md:col-span-2"
            >
              + إضافة المهمة إلى المشروع
            </button>
          </form>

          {members.length === 0 && (
            <p className="mt-4 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-400">
              لا يوجد أعضاء مسجلون. يمكنك إضافة أعضاء من صفحة فريق الذكاء الاصطناعي أولًا.
            </p>
          )}
        </section>

        {/* قائمة المهام */}
        <section className="rounded-3xl border border-slate-700/60 bg-[#111d31] p-6 shadow-xl md:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black">مهام المشروع</h2>
              <p className="mt-2 text-sm text-slate-400">
                إدارة المهام وتحديث حالتها ومتابعة المسؤولين ومواعيد التسليم.
              </p>
            </div>

            <span className="rounded-xl bg-blue-500/15 px-4 py-2 text-sm font-bold text-blue-400">
              {projectTasks.length} مهمة
            </span>
          </div>

          <div className="space-y-5">
            {projectTasks.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-700 py-12 text-center">
                <div className="text-4xl">📋</div>
                <p className="mt-3 font-bold text-slate-300">
                  لا توجد مهام لهذا المشروع حتى الآن
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  أضف أول مهمة من النموذج الموجود بالأعلى.
                </p>
              </div>
            )}

            {projectTasks.map((task) => {
              const assignedMember = members.find(
                (member) => member.id === task.assignedTo
              );

              const isOverdue =
                Boolean(task.dueDate) &&
                task.dueDate! < today &&
                task.status !== "مكتمل";

              return (
                <article
                  key={task.id}
                  className="rounded-2xl border border-slate-700/60 bg-[#0b1527] p-5 transition hover:border-slate-600"
                >
                  {/* عنوان المهمة وحالتها */}
                  <div className="flex flex-wrap items-center gap-3">
                    {editingTask === task.id ? (
                      <input
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        className={`${inputStyle} min-w-0 flex-1`}
                      />
                    ) : (
                      <h3
                        className={`min-w-0 flex-1 text-base font-black ${
                          task.status === "مكتمل"
                            ? "text-slate-500 line-through"
                            : "text-white"
                        }`}
                      >
                        {task.title}
                      </h3>
                    )}

                    <select
                      value={task.status}
                      onChange={(e) =>
                        changeTaskStatus(task.id, e.target.value)
                      }
                      className={`rounded-xl border-0 px-4 py-2 text-xs font-bold outline-none ${statusStyle(task.status)}`}
                    >
                      <option>قادم</option>
                      <option>قيد التنفيذ</option>
                      <option>مكتمل</option>
                    </select>
                  </div>

                  {/* وصف المهمة */}
                  <div className="mt-4 rounded-xl border border-slate-700/50 bg-[#111d31] p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-400">
                        وصف المهمة
                      </label>

                      {editingDescriptionTask === task.id ? (
                        <span className="text-xs text-blue-400">
                          وضع التعديل
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDescriptionTask(task.id);
                            setEditingDescription(task.description ?? "");
                          }}
                          className="text-xs font-bold text-blue-400 hover:text-blue-300"
                        >
                          تعديل الوصف
                        </button>
                      )}
                    </div>

                    {editingDescriptionTask === task.id ? (
                      <>
                        <textarea
                          value={editingDescription}
                          onChange={(e) =>
                            setEditingDescription(e.target.value)
                          }
                          rows={3}
                          placeholder="اكتب وصف المهمة..."
                          className={inputStyle}
                        />

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => saveTaskDescription(task.id)}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            حفظ الوصف
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingDescriptionTask(null);
                              setEditingDescription("");
                            }}
                            className="rounded-lg bg-slate-700 px-4 py-2 text-xs font-bold text-white"
                          >
                            إلغاء
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">
                        {task.description?.trim() ||
                          "لا يوجد وصف لهذه المهمة حتى الآن."}
                      </p>
                    )}
                  </div>

                  {/* الأولوية وموعد التسليم */}
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelStyle}>أولوية المهمة</label>
                      <select
                        value={task.priority ?? "متوسطة"}
                        onChange={(e) =>
                          updateTaskDetails(
                            task.id,
                            { priority: e.target.value },
                            `الأولوية إلى ${e.target.value}`
                          )
                        }
                        className={inputStyle}
                      >
                        {PRIORITIES.map((priority) => (
                          <option key={priority}>{priority}</option>
                        ))}
                      </select>

                      <span
                        className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${priorityStyle(task.priority)}`}
                      >
                        {task.priority ?? "متوسطة"}
                      </span>
                    </div>

                    <div>
                      <label className={labelStyle}>تاريخ التسليم</label>
                      <input
                        type="date"
                        value={task.dueDate ?? ""}
                        onChange={(e) =>
                          updateTaskDetails(
                            task.id,
                            { dueDate: e.target.value },
                            e.target.value
                              ? `موعد التسليم إلى ${e.target.value}`
                              : "حذف موعد التسليم"
                          )
                        }
                        className={inputStyle}
                      />

                      {task.dueDate ? (
                        <p
                          className={`mt-2 text-xs font-bold ${
                            isOverdue ? "text-rose-400" : "text-slate-400"
                          }`}
                        >
                          {isOverdue
                            ? "⚠️ تأخرت المهمة عن موعد التسليم"
                            : `موعد التسليم: ${task.dueDate}`}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">
                          لم يتم تحديد موعد تسليم.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* المسؤول */}
                  <div className="mt-4">
                    <label className={labelStyle}>
                      العضو المسؤول
                    </label>

                    <select
                      value={task.assignedTo ?? ""}
                      onChange={(e) =>
                        assignTask(
                          task.id,
                          e.target.value ? Number(e.target.value) : null
                        )
                      }
                      className={inputStyle}
                    >
                      <option value="">بدون مسؤول</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} - {member.role}
                        </option>
                      ))}
                    </select>

                    <p className="mt-2 text-xs text-slate-400">
                      المسؤول الحالي:{" "}
                      <span className="font-bold text-blue-400">
                        {assignedMember?.name ?? "لم يتم الإسناد"}
                      </span>
                    </p>
                  </div>

                  {/* أزرار المهمة */}
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-700/50 pt-4">
                    {editingTask === task.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => saveTaskTitle(task.id)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          حفظ الاسم
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(null);
                            setEditingTitle("");
                          }}
                          className="rounded-lg bg-slate-700 px-4 py-2 text-xs font-bold text-white"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task.id);
                          setEditingTitle(task.title);
                        }}
                        className="rounded-lg bg-blue-500/10 px-4 py-2 text-xs font-bold text-blue-400 hover:bg-blue-500/20"
                      >
                        ✏️ تعديل الاسم
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      className="rounded-lg bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20"
                    >
                      🗑 حذف المهمة
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="pb-5 text-center text-xs text-slate-500">
          Mohamed OS · إدارة المشاريع والمهام · الإصدار 0.5
        </footer>
      </div>
    </main>
  );
}

export default function ProjectDetailsPage() {
  return (
    <Suspense
      fallback={
        <main
          dir="rtl"
          className="min-h-screen bg-[#080f1e] p-10 text-center text-white"
        >
          جاري تحميل المشروع...
        </main>
      }
    >
      <ProjectDetailsContent />
    </Suspense>
  );
}
