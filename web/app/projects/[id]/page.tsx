
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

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
  category: string;
  status: string;
  projectId: number | null;
  assignedTo?: number | null;
};

export default function ProjectDetailsPage() {
  const params = useParams();
  const projectId = Number(params.id);

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [newTask, setNewTask] = useState("");
  const [newAssignee, setNewAssignee] = useState("");
  const [editingTask, setEditingTask] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem("mohamed-os-projects");
      const savedTasks = localStorage.getItem("mohamed-os-tasks");
      const savedMembers = localStorage.getItem("mohamed-os-team");

      if (savedProjects) {
        const parsed = JSON.parse(savedProjects);
        if (Array.isArray(parsed)) setProjects(parsed);
      }

      if (savedTasks) {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) {
          setTasks(parsed.map((task) => ({
            ...task,
            projectId: task.projectId ?? null,
            assignedTo: task.assignedTo ?? null,
          })));
        }
      }

      if (savedMembers) {
        const parsed = JSON.parse(savedMembers);
        if (Array.isArray(parsed)) setMembers(parsed);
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
  const projectTasks = tasks.filter((task) => task.projectId === projectId);

  const completed = projectTasks.filter((task) => task.status === "مكتمل").length;
  const active = projectTasks.filter((task) => task.status === "قيد التنفيذ").length;
  const upcoming = projectTasks.filter((task) => task.status === "قادم").length;

  function updateProject(changes: Partial<Project>) {
    setProjects((current) =>
      current.map((item) =>
        item.id === projectId ? { ...item, ...changes } : item
      )
    );
  }

  function addTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newTask.trim()) return;

    setTasks((current) => [
      ...current,
      {
        id: Date.now(),
        title: newTask.trim(),
        category: "مهمة مشروع",
        status: "قادم",
        projectId,
        assignedTo: newAssignee ? Number(newAssignee) : null,
      },
    ]);

    setNewTask("");
    setNewAssignee("");
  }

  function changeTaskStatus(id: number, status: string) {
    setTasks((current) =>
      current.map((task) => task.id === id ? { ...task, status } : task)
    );
  }

  function assignTask(id: number, assignedTo: number | null) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, assignedTo } : task
      )
    );
  }

  function saveTaskTitle(id: number) {
    if (!editingTitle.trim()) return;

    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, title: editingTitle.trim() } : task
      )
    );

    setEditingTask(null);
    setEditingTitle("");
  }

  function deleteTask(id: number) {
    if (!window.confirm("هل تريد حذف هذه المهمة؟")) return;
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  if (!loaded) {
    return <main className="p-10 text-center" dir="rtl">جاري تحميل المشروع...</main>;
  }

  if (!project) {
    return (
      <main dir="rtl" className="min-h-screen bg-slate-50 p-8 text-center">
        <h1 className="text-2xl font-black">المشروع غير موجود</h1>
        <Link href="/projects" className="mt-5 inline-block text-blue-700">
          العودة إلى المشاريع
        </Link>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white px-5 py-5 md:px-8">
        <Link href="/projects" className="text-sm font-bold text-slate-500">
          ← العودة إلى المشاريع
        </Link>
        <h1 className="mt-3 text-2xl font-black">{project.name}</h1>
        <p className="mt-1 text-sm text-slate-500">
          تفاصيل المشروع وإدارة مهامه · Mohamed OS 0.6.1
        </p>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 p-5 md:p-8">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "إجمالي المهام", value: projectTasks.length },
            { label: "مكتملة", value: completed },
            { label: "قيد التنفيذ", value: active },
            { label: "قادمة", value: upcoming },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-black">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-extrabold">بيانات المشروع</h2>

          <label className="block text-sm font-bold">اسم المشروع</label>
          <input
            value={project.name}
            onChange={(e) => updateProject({ name: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-4 py-3"
          />

          <label className="block text-sm font-bold">وصف المشروع</label>
          <textarea
            value={project.description}
            onChange={(e) => updateProject({ description: e.target.value })}
            rows={3}
            className="w-full rounded-xl border border-slate-200 px-4 py-3"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold">التصنيف</label>
              <select
                value={project.category}
                onChange={(e) => updateProject({ category: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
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
              <label className="mb-2 block text-sm font-bold">الأولوية</label>
              <select
                value={project.priority}
                onChange={(e) => updateProject({ priority: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
              >
                <option>عالية</option>
                <option>متوسطة</option>
                <option>منخفضة</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">حالة المشروع</label>
              <select
                value={project.status}
                onChange={(e) => updateProject({ status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
              >
                <option>قيد التنفيذ</option>
                <option>متوقف</option>
                <option>مكتمل</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-2 flex justify-between text-sm font-bold">
              <label>نسبة الإنجاز</label>
              <span>{project.progress}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={project.progress}
              onChange={(e) => updateProject({ progress: Number(e.target.value) })}
              className="w-full accent-blue-700"
            />
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${project.progress}%` }} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">مهام المشروع</h2>
              <p className="mt-1 text-sm text-slate-500">
                أضف المهمة وحدد عضو الفريق المسؤول عنها.
              </p>
            </div>
            <Link href="/team" className="text-sm font-bold text-blue-700">
              إدارة الفريق ←
            </Link>
          </div>

          <form onSubmit={addTask} className="mt-5 grid gap-3 sm:grid-cols-2">
            <input
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="اسم المهمة الجديدة..."
              required
              className="rounded-xl border border-slate-200 px-4 py-3"
            />

            <select
              value={newAssignee}
              onChange={(e) => setNewAssignee(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3"
            >
              <option value="">بدون مسؤول</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} - {member.role}
                </option>
              ))}
            </select>

            <button className="rounded-xl bg-blue-700 px-6 py-3 font-bold text-white sm:col-span-2">
              + إضافة مهمة وإسنادها
            </button>
          </form>

          {members.length === 0 && (
            <p className="mt-3 text-sm text-amber-700">
              لا يوجد أعضاء مسجلون. أضف أعضاء من صفحة فريق الذكاء الاصطناعي أولًا.
            </p>
          )}

          <div className="mt-5 space-y-3">
            {projectTasks.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                لا توجد مهام حتى الآن.
              </p>
            )}

            {projectTasks.map((task) => {
              const assignedMember = members.find(
                (member) => member.id === task.assignedTo
              );

              return (
                <article key={task.id} className="rounded-xl bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    {editingTask === task.id ? (
                      <input
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2"
                      />
                    ) : (
                      <span className={`min-w-0 flex-1 font-bold ${task.status === "مكتمل" ? "text-slate-400 line-through" : ""}`}>
                        {task.title}
                      </span>
                    )}

                    <select
                      value={task.status}
                      onChange={(e) => changeTaskStatus(task.id, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option>قادم</option>
                      <option>قيد التنفيذ</option>
                      <option>مكتمل</option>
                    </select>
                  </div>

                  <div className="mt-3">
                    <label className="mb-2 block text-xs font-bold text-slate-500">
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
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">بدون مسؤول</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} - {member.role}
                        </option>
                      ))}
                    </select>
                    <p className="mt-2 text-xs text-slate-500">
                      المسؤول الحالي: {assignedMember?.name ?? "لم يتم الإسناد"}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {editingTask === task.id ? (
                      <>
                        <button
                          onClick={() => saveTaskTitle(task.id)}
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                        >
                          حفظ الاسم
                        </button>
                        <button
                          onClick={() => setEditingTask(null)}
                          className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-bold"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingTask(task.id);
                          setEditingTitle(task.title);
                        }}
                        className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"
                      >
                        تعديل الاسم
                      </button>
                    )}

                    <button
                      onClick={() => deleteTask(task.id)}
                      className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
                    >
                      حذف المهمة
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · ربط الفريق بالمهام · الإصدار 0.6.1
        </footer>
      </div>
    </main>
  );
}
