
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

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
};

export default function TeamTasksPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("الكل");

  useEffect(() => {
    try {
      const savedMembers = localStorage.getItem("mohamed-os-team");
      const savedProjects = localStorage.getItem("mohamed-os-projects");
      const savedTasks = localStorage.getItem("mohamed-os-tasks");

      if (savedMembers) setMembers(JSON.parse(savedMembers));
      if (savedProjects) setProjects(JSON.parse(savedProjects));
      if (savedTasks) setTasks(JSON.parse(savedTasks));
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
    setTasks((current) =>
      current.map((task) => task.id === id ? { ...task, status } : task)
    );
  }

  if (!loaded) {
    return <main dir="rtl" className="p-10 text-center">جاري التحميل...</main>;
  }

  const assignedTasks = tasks.filter((task) => task.assignedTo != null);
  const completed = assignedTasks.filter((task) => task.status === "مكتمل").length;
  const inProgress = assignedTasks.filter((task) => task.status === "قيد التنفيذ").length;
  const pending = assignedTasks.filter((task) => task.status === "قادم").length;

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b bg-white px-5 py-5 md:px-8">
        <Link href="/team" className="text-sm font-bold text-slate-500">
          ← العودة إلى الفريق
        </Link>
        <h1 className="mt-3 text-2xl font-black">متابعة مهام الفريق</h1>
        <p className="mt-1 text-sm text-slate-500">
          راقب التكليفات والإنجاز لكل عضو.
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
            <div key={item.label} className="rounded-2xl border bg-white p-4">
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-black">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">تكليفات الأعضاء</h2>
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
            {members.map((member) => {
              const memberTasks = assignedTasks.filter(
                (task) => task.assignedTo === member.id &&
                (filter === "الكل" || task.status === filter)
              );

              const memberCompleted = assignedTasks.filter(
                (task) => task.assignedTo === member.id && task.status === "مكتمل"
              ).length;

              const memberTotal = assignedTasks.filter(
                (task) => task.assignedTo === member.id
              ).length;

              return (
                <article key={member.id} className="rounded-2xl border p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-extrabold">{member.name}</h3>
                      <p className="mt-1 text-xs text-blue-700">{member.role}</p>
                      <p className="mt-1 text-xs text-slate-500">{member.specialty}</p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                      {memberCompleted} / {memberTotal} مكتملة
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${memberTotal ? (memberCompleted / memberTotal) * 100 : 0}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4 space-y-3">
                    {memberTasks.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        لا توجد تكليفات مطابقة لهذا الاختيار.
                      </p>
                    ) : (
                      memberTasks.map((task) => {
                        const project = projects.find(
                          (item) => item.id === task.projectId
                        );

                        return (
                          <div key={task.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-bold">{task.title}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                المشروع: {project?.name ?? "مشروع محذوف"}
                              </p>
                            </div>
                            <select
                              value={task.status}
                              onChange={(e) => changeStatus(task.id, e.target.value)}
                              className="rounded-lg border bg-white px-3 py-2 text-xs"
                            >
                              <option>قادم</option>
                              <option>قيد التنفيذ</option>
                              <option>مكتمل</option>
                            </select>
                            {task.projectId && (
                              <Link
                                href={`/projects/${task.projectId}`}
                                className="text-xs font-bold text-blue-700"
                              >
                                فتح المشروع
                              </Link>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · متابعة الفريق · 0.7
        </footer>
      </div>
    </main>
  );
}
