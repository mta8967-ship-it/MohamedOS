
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
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("مشروع شخصي");
  const [priority, setPriority] = useState("متوسطة");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mohamed-os-projects");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setProjects(parsed);
      }
    } catch {
      console.error("تعذر تحميل المشاريع");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("mohamed-os-projects", JSON.stringify(projects));
    }
  }, [projects, loaded]);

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
    if (window.confirm("هل تريد حذف هذا المشروع؟")) {
      setProjects((current) => current.filter((project) => project.id !== id));
    }
  }

  const completed = projects.filter((p) => p.status === "مكتمل").length;
  const active = projects.filter((p) => p.status === "قيد التنفيذ").length;

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 md:px-8">
        <div>
          <a href="/" className="text-sm font-bold text-slate-500 hover:text-slate-900">
            ← العودة إلى لوحة التحكم
          </a>
          <h1 className="mt-2 text-2xl font-black">إدارة المشاريع</h1>
          <p className="mt-1 text-sm text-slate-500">
            مركز متابعة وتنظيم جميع مشاريعك.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          Mohamed OS
        </span>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-5 md:p-8">
        <section className="rounded-3xl bg-slate-900 p-7 text-white">
          <p className="text-sm text-slate-300">مساحة إنجازك</p>
          <h2 className="mt-2 text-3xl font-black">أفكارك تتحول إلى مشاريع.</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            تابع تقدمك، نظم أولوياتك، وأضف مشاريع جديدة في مكان واحد.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">إجمالي المشاريع</p>
            <p className="mt-2 text-3xl font-black">{projects.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">مشاريع نشطة</p>
            <p className="mt-2 text-3xl font-black">{active}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">مشاريع مكتملة</p>
            <p className="mt-2 text-3xl font-black">{completed}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">مشاريعي</h2>
              <p className="mt-1 text-sm text-slate-500">
                كل مشروع له حالة وأولوية ونسبة إنجاز.
              </p>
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
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"
                >
                  <option>مشروع شخصي</option>
                  <option>تطوير الألعاب</option>
                  <option>العمل</option>
                  <option>الدراسة</option>
                  <option>البرمجة</option>
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"
                >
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

          <div className="space-y-4">
            {projects.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-400">
                لا توجد مشاريع. أضف مشروعك الأول.
              </p>
            )}

            {projects.map((project) => (
              <article key={project.id} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-extrabold">{project.name}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {project.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-slate-100 px-3 py-2">{project.category}</span>
                      <span className="rounded-full bg-amber-50 px-3 py-2 text-amber-700">
                        الأولوية: {project.priority}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteProject(project.id)}
                    className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    حذف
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
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · إدارة المشاريع · الإصدار 0.3
        </footer>
      </div>
    </main>
  );
}
