
"use client";

import { useEffect, useState } from "react";

type Project = {
  id: number;
  name: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  progress: number;
};

type Task = {
  id: number;
  title: string;
  category: string;
  status: string;
  projectId: number | null;
};

const initialProjects: Project[] = [
  {
    id: 1,
    name: "Star Career",
    description: "تطوير لعبة كرة قدم ثلاثية الأبعاد بنظام مسيرة اللاعب.",
    category: "تطوير الألعاب",
    status: "قيد التنفيذ",
    priority: "عالية",
    progress: 10,
  },
  {
    id: 2,
    name: "Mohamed OS",
    description: "بناء نظام شخصي لإدارة المشاريع والدراسة والعمل والحياة.",
    category: "نظام شخصي",
    status: "قيد التنفيذ",
    priority: "عالية",
    progress: 20,
  },
];

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("مشروع شخصي");
  const [priority, setPriority] = useState("متوسطة");

  const [newTask, setNewTask] = useState("");
  const [taskProject, setTaskProject] = useState<number | null>(null);

  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem("mohamed-os-projects");
      const savedTasks = localStorage.getItem("mohamed-os-tasks");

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
          })));
        }
      }
    } catch {
      console.error("تعذر تحميل البيانات المحفوظة");
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("mohamed-os-projects", JSON.stringify(projects));
    localStorage.setItem("mohamed-os-tasks", JSON.stringify(tasks));
  }, [projects, tasks, loaded]);

  function addProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;

    const project: Project = {
      id: Date.now(),
      name: name.trim(),
      description: description.trim(),
      category,
      status: "قيد التنفيذ",
      priority,
      progress: 0,
    };

    setProjects((current) => [...current, project]);
    setName("");
    setDescription("");
    setPriority("متوسطة");
    setShowForm(false);
  }

  function updateProject(id: number, changes: Partial<Project>) {
    setProjects((current) =>
      current.map((project) =>
        project.id === id ? { ...project, ...changes } : project
      )
    );
  }

  function deleteProject(id: number) {
    const projectTasks = tasks.filter((task) => task.projectId === id);

    const message = projectTasks.length
      ? `المشروع مرتبط بـ ${projectTasks.length} مهمة. حذف المشروع سيفصل هذه المهام عنه، ولن يحذفها. هل تريد المتابعة؟`
      : "هل تريد حذف هذا المشروع؟";

    if (window.confirm(message)) {
      setProjects((current) => current.filter((project) => project.id !== id));
      setTasks((current) =>
        current.map((task) =>
          task.projectId === id ? { ...task, projectId: null } : task
        )
      );
    }
  }

  function addTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newTask.trim() || taskProject === null) return;

    const task: Task = {
      id: Date.now(),
      title: newTask.trim(),
      category: "مهمة مشروع",
      status: "قادم",
      projectId: taskProject,
    };

    setTasks((current) => [...current, task]);
    setNewTask("");
  }

  function changeTaskStatus(id: number, status: string) {
    setTasks((current) =>
      current.map((task) => task.id === id ? { ...task, status } : task)
    );
  }

  function deleteTask(id: number) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  const completed = projects.filter((p) => p.status === "مكتمل").length;
  const active = projects.filter((p) => p.status === "قيد التنفيذ").length;
  const completedTasks = tasks.filter((task) => task.status === "مكتمل").length;

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 md:px-8">
        <div>
          <a href="/" className="text-sm font-bold text-slate-500 hover:text-slate-900">
            ← العودة إلى لوحة التحكم
          </a>
          <h1 className="mt-2 text-2xl font-black">إدارة المشاريع</h1>
          <p className="mt-1 text-sm text-slate-500">المشاريع والمهام في مكان واحد.</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          Mohamed OS · 0.4
        </span>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-5 md:p-8">
        <section className="rounded-3xl bg-slate-900 p-7 text-white">
          <p className="text-sm text-slate-300">مساحة إنجازك</p>
          <h2 className="mt-2 text-3xl font-black">كل مشروع له مهامه.</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            أضف المهام داخل مشاريعها، وتابع التنفيذ ونسبة الإنجاز.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "إجمالي المشاريع", value: projects.length },
            { label: "مشاريع نشطة", value: active },
            { label: "مشاريع مكتملة", value: completed },
            { label: "مهام مكتملة", value: completedTasks },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-black">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">مشاريعي</h2>
              <p className="mt-1 text-sm text-slate-500">إدارة المشاريع والمهام التابعة لها.</p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-700"
            >
              + مشروع جديد
            </button>
          </div>

          {showForm && (
            <form onSubmit={addProject} className="mb-6 space-y-3 rounded-xl bg-slate-50 p-4">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم المشروع"
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="وصف المشروع"
                rows={3}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">
                  <option>مشروع شخصي</option>
                  <option>تطوير الألعاب</option>
                  <option>العمل</option>
                  <option>الدراسة</option>
                  <option>البرمجة</option>
                </select>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">
                  <option>عالية</option>
                  <option>متوسطة</option>
                  <option>منخفضة</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white">
                  حفظ المشروع
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="rounded-xl bg-slate-200 px-5 py-3 text-sm font-bold">
                  إلغاء
                </button>
              </div>
            </form>
          )}

          <form onSubmit={addTask} className="mb-6 grid grid-cols-1 gap-3 rounded-xl bg-blue-50 p-4 sm:grid-cols-3">
            <input
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="اكتب مهمة جديدة..."
              required
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm sm:col-span-2"
            />
            <select
              value={taskProject ?? ""}
              onChange={(e) => setTaskProject(e.target.value ? Number(e.target.value) : null)}
              required
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"
            >
              <option value="">اختر المشروع</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
            <button type="submit" disabled={!projects.length} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:col-span-3">
              + إضافة مهمة للمشروع
            </button>
          </form>

          <div className="space-y-5">
            {projects.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">لا توجد مشاريع. أضف مشروعك الأول.</p>
            )}

            {projects.map((project) => {
              const projectTasks = tasks.filter((task) => task.projectId === project.id);
              const done = projectTasks.filter((task) => task.status === "مكتمل").length;

              return (
                <article key={project.id} className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-extrabold">{project.name}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500">{project.description}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-slate-100 px-3 py-2">{project.category}</span>
                        <span className="rounded-full bg-amber-50 px-3 py-2 text-amber-700">الأولوية: {project.priority}</span>
                        <span className="rounded-full bg-blue-50 px-3 py-2 text-blue-700">{projectTasks.length} مهمة</span>
                      </div>
                    </div>
                    <button onClick={() => deleteProject(project.id)} className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">
                      حذف المشروع
                    </button>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <label className="text-sm font-bold">حالة المشروع</label>
                    <select
                      value={project.status}
                      onChange={(e) => updateProject(project.id, { status: e.target.value })}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option>قيد التنفيذ</option>
                      <option>متوقف</option>
                      <option>مكتمل</option>
                    </select>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <label className="text-sm font-bold">نسبة الإنجاز</label>
                    <span className="text-sm font-black">{project.progress}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={project.progress}
                    onChange={(e) => updateProject(project.id, { progress: Number(e.target.value) })}
                    className="mt-3 w-full accent-slate-900"
                  />
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${project.progress}%` }} />
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="font-bold">مهام المشروع</h4>
                      <span className="text-xs text-slate-500">{done} من {projectTasks.length} مكتملة</span>
                    </div>

                    {projectTasks.length === 0 && (
                      <p className="py-3 text-sm text-slate-400">لا توجد مهام مرتبطة بهذا المشروع حتى الآن.</p>
                    )}

                    <div className="space-y-3">
                      {projectTasks.map((task) => (
                        <div key={task.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                          <span className="min-w-0 flex-1 text-sm font-semibold">{task.title}</span>
                          <div className="flex items-center gap-2">
                            <select
                              value={task.status}
                              onChange={(e) => changeTaskStatus(task.id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                            >
                              <option>قادم</option>
                              <option>قيد التنفيذ</option>
                              <option>مكتمل</option>
                            </select>
                            <button onClick={() => deleteTask(task.id)} className="rounded-lg px-2 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100">
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-extrabold">مهام غير مرتبطة بمشروع</h2>
          <p className="mt-1 text-sm text-slate-500">المهام القديمة أو العامة التي لم يتم ربطها بمشروع.</p>
          {tasks.filter((task) => task.projectId === null || !projects.some((p) => p.id === task.projectId)).length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">لا توجد مهام عامة.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {tasks.filter((task) => task.projectId === null || !projects.some((p) => p.id === task.projectId)).map((task) => (
                <div key={task.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                  <span className="text-sm font-semibold">{task.title}</span>
                  <div className="flex gap-2">
                    <select
                      value={task.projectId ?? ""}
                      onChange={(e) => setTasks((current) => current.map((t) => t.id === task.id ? { ...t, projectId: e.target.value ? Number(e.target.value) : null } : t))}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                    >
                      <option value="">بدون مشروع</option>
                      {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                    </select>
                    <button onClick={() => deleteTask(task.id)} className="rounded-lg px-2 py-2 text-xs font-bold text-rose-600">حذف</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · إدارة المشاريع والمهام · الإصدار 0.4
        </footer>
      </div>
    </main>
  );
}
