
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

const initialTasks: Task[] = [
  { id: 1, title: "تأسيس موقع Mohamed OS", category: "النظام", status: "قيد التنفيذ", projectId: 2 },
  { id: 2, title: "ربط مستودع GitHub", category: "التطوير", status: "مكتمل", projectId: 2 },
  { id: 3, title: "تجهيز نظام n8n", category: "الأتمتة", status: "قادم", projectId: 2 },
];

const initialProjects: Project[] = [
  { id: 1, name: "Star Career", description: "لعبة كرة قدم ثلاثية الأبعاد.", category: "تطوير الألعاب", status: "قيد التنفيذ", priority: "عالية", progress: 10 },
  { id: 2, name: "Mohamed OS", description: "نظام إدارة شخصي.", category: "نظام شخصي", status: "قيد التنفيذ", priority: "عالية", progress: 20 },
];

const sections = [
  { icon: "🎮", title: "مشاريعي", desc: "Star Career وإدارة المشاريع", color: "bg-blue-50 text-blue-700" },
  { icon: "🤖", title: "فريق الذكاء الاصطناعي", desc: "المساعدون والمهام والتقارير", color: "bg-violet-50 text-violet-700" },
  { icon: "📚", title: "الدراسة والتعلم", desc: "الدبلومة والمحاضرات والمراجعة", color: "bg-emerald-50 text-emerald-700" },
  { icon: "💼", title: "العمل والتطوير", desc: "الوظائف والسيرة الذاتية", color: "bg-amber-50 text-amber-700" },
  { icon: "💰", title: "الميزانية", desc: "المصروفات والالتزامات", color: "bg-rose-50 text-rose-700" },
  { icon: "📅", title: "الحياة اليومية", desc: "المواعيد والأهداف الشخصية", color: "bg-cyan-50 text-cyan-700" },
];

function statusStyle(status: string) {
  if (status === "مكتمل") return "bg-emerald-100 text-emerald-700";
  if (status === "قيد التنفيذ") return "bg-blue-100 text-blue-700";
  return "bg-amber-100 text-amber-700";
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [loaded, setLoaded] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("النظام");
  const [newStatus, setNewStatus] = useState("قادم");
  const [newProjectId, setNewProjectId] = useState("");

  useEffect(() => {
    try {
      const savedTasks = localStorage.getItem("mohamed-os-tasks");
      const savedProjects = localStorage.getItem("mohamed-os-projects");

      if (savedTasks) {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) {
          setTasks(parsed.map((task) => ({
            ...task,
            projectId: task.projectId ?? null,
          })));
        }
      }

      if (savedProjects) {
        const parsed = JSON.parse(savedProjects);
        if (Array.isArray(parsed)) setProjects(parsed);
      }
    } catch {
      console.error("تعذر تحميل البيانات المحفوظة");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("mohamed-os-tasks", JSON.stringify(tasks));
    localStorage.setItem("mohamed-os-projects", JSON.stringify(projects));
  }, [tasks, projects, loaded]);

  function addTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const task: Task = {
      id: Date.now(),
      title: newTitle.trim(),
      category: newCategory,
      status: newStatus,
      projectId: newProjectId ? Number(newProjectId) : null,
    };

    setTasks((current) => [...current, task]);
    setNewTitle("");
    setNewStatus("قادم");
  }

  function changeStatus(id: number, status: string) {
    setTasks((current) =>
      current.map((task) => task.id === id ? { ...task, status } : task)
    );
  }

  function deleteTask(id: number) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  const activeTasks = tasks.filter((task) => task.status === "قيد التنفيذ").length;
  const completedTasks = tasks.filter((task) => task.status === "مكتمل").length;

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-l border-slate-200 bg-white p-5 lg:flex lg:flex-col">
          <div className="mb-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-xl text-white">M</div>
              <div>
                <h1 className="text-xl font-extrabold">Mohamed OS</h1>
                <p className="text-xs text-slate-500">مركز التحكم الشخصي</p>
              </div>
            </div>
          </div>

          <p className="mb-3 text-xs font-bold text-slate-400">القائمة الرئيسية</p>
          <nav className="space-y-2">
            {["لوحة التحكم", "مشاريعي", "فريق الذكاء الاصطناعي", "الدراسة والتعلم", "العمل والتطوير", "الميزانية", "الحياة اليومية"].map((item, i) => {
              const hrefs = ["/", "/projects", "/team", "/study", "/work", "/budget", "/life"];

              return (
                <a
                  key={item}
                  href={hrefs[i]}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${
                    i === 0
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>{["⌂", "▣", "✧", "▤", "▥", "◉", "▦"][i]}</span>
                  {item}
                </a>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl bg-slate-900 p-4 text-white">
            <p className="font-bold">مساحة واحدة لكل شيء</p>
            <p className="mt-2 text-xs leading-6 text-slate-300">نظامك الشخصي لإدارة المشاريع والتعلم والعمل والحياة اليومية.</p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
            <div>
              <p className="text-xs text-slate-500">مركز التحكم الشخصي</p>
              <h2 className="mt-1 text-lg font-extrabold md:text-xl">لوحة التحكم الرئيسية</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 sm:inline">● النظام يعمل محليًا</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 font-bold">م</div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 md:p-8">
            <div className="overflow-hidden rounded-3xl bg-slate-900 p-6 text-white md:p-9">
              <p className="text-sm text-slate-300">أهلاً بك في مساحتك الخاصة</p>
              <h2 className="mt-3 text-3xl font-black md:text-4xl">كل أهدافك في مكان واحد.</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">Mohamed OS هو مركز إدارة مشاريعك ومهامك ودراستك وعملك، وقاعدة بناء مساعدك الذكي.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#projects" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 hover:bg-slate-200">استكشف أقسام النظام</a>
                <span className="rounded-xl border border-slate-600 px-5 py-3 text-sm text-slate-300">الإصدار 0.4</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: "المشاريع", value: String(projects.length).padStart(2, "0"), icon: "🎯" },
                { label: "المهام المكتملة", value: String(completedTasks).padStart(2, "0"), icon: "✅" },
                { label: "المهام قيد التنفيذ", value: String(activeTasks).padStart(2, "0"), icon: "📌" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">{stat.label}</span>
                    <span className="text-xl">{stat.icon}</span>
                  </div>
                  <p className="mt-3 text-3xl font-black">{stat.value}</p>
                </div>
              ))}
            </div>

            <div id="projects">
              <div className="mb-4">
                <h3 className="text-xl font-extrabold">أقسام النظام</h3>
                <p className="mt-1 text-sm text-slate-500">المساحات الرئيسية لإدارة حياتك ومشاريعك.</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {sections.map((section) => {
                  const href =
                    section.title === "مشاريعي"
                      ? "/projects"
                      : section.title === "فريق الذكاء الاصطناعي"
                        ? "/team"
                        : null;

                  const content = (
                    <>
                      <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${section.color}`}>{section.icon}</div>
                      <h4 className="font-extrabold">{section.title}</h4>
                      <p className="mt-2 text-sm text-slate-500">{section.desc}</p>
                      <p className={`mt-5 text-xs font-bold ${href ? "text-blue-600" : "text-slate-400"}`}>
                        {href
                          ? section.title === "مشاريعي" ? "افتح المشاريع ←" : "افتح فريق الذكاء الاصطناعي ←"
                          : "قريبًا ←"}
                      </p>
                    </>
                  );

                  return href ? (
                    <a
                      key={section.title}
                      href={href}
                      className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={section.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      {content}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5">
                <h3 className="text-lg font-extrabold">إضافة مهمة جديدة</h3>
                <p className="mt-1 text-sm text-slate-500">اربط كل مهمة بالمشروع التابع لها.</p>
              </div>

              <form onSubmit={addTask} className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="اكتب اسم المهمة..."
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 md:col-span-2"
                  required
                />
                <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none">
                  <option>النظام</option>
                  <option>التطوير</option>
                  <option>الأتمتة</option>
                  <option>Star Career</option>
                  <option>الدراسة</option>
                  <option>العمل</option>
                  <option>شخصي</option>
                </select>
                <select value={newProjectId} onChange={(e) => setNewProjectId(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none">
                  <option value="">بدون مشروع</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none md:col-span-2">
                  <option>قادم</option>
                  <option>قيد التنفيذ</option>
                  <option>مكتمل</option>
                </select>
                <button type="submit" className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-700 md:col-span-2">
                  + إضافة المهمة
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold">متابعة التنفيذ</h3>
                  <p className="mt-1 text-sm text-slate-500">مهامك وحالة كل مهمة والمشروع التابع لها.</p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  {completedTasks} مهام مكتملة
                </span>
              </div>

              <div className="space-y-4">
                {tasks.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-400">لا توجد مهام حاليًا. أضف أول مهمة!</p>
                )}

                {tasks.map((task) => {
                  const project = projects.find((item) => item.id === task.projectId);

                  return (
                    <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{task.title}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {task.category} · {project ? project.name : "بدون مشروع"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={task.status}
                          onChange={(e) => changeStatus(task.id, e.target.value)}
                          className={`rounded-full border-0 px-3 py-2 text-xs font-bold outline-none ${statusStyle(task.status)}`}
                        >
                          <option>قادم</option>
                          <option>قيد التنفيذ</option>
                          <option>مكتمل</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <footer className="pb-4 text-center text-xs text-slate-400">
              Mohamed OS · مساحتك الخاصة لإدارة كل شيء · الإصدار 0.4
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
