
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addActivity } from "../../lib/activity";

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
  status: string;
  assignedTo?: number | null;
};

const initialMembers: Member[] = [
  {
    id: 1,
    name: "مدير المشروع",
    role: "Project Manager",
    specialty: "التخطيط والتنسيق",
    status: "نشط",
    description: "يتابع تقدم المشروع ويوزع المهام ويراجع التقارير.",
  },
  {
    id: 2,
    name: "مهندس البرمجة",
    role: "Developer",
    specialty: "تطوير الواجهات والأنظمة",
    status: "متاح",
    description: "يكتب الأكواد وينفذ المميزات الجديدة.",
  },
  {
    id: 3,
    name: "مهندس الاختبار",
    role: "QA Engineer",
    specialty: "اختبار الجودة واكتشاف الأخطاء",
    status: "متاح",
    description: "يراجع الأكواد ويختبر الوظائف قبل اعتمادها.",
  },
  {
    id: 4,
    name: "باحث ومحلل",
    role: "Research Analyst",
    specialty: "البحث والتحليل",
    status: "متاح",
    description: "يجمع المعلومات ويقارن الحلول ويقدم التوصيات.",
  },
];

const statuses = [
  { value: "متاح", style: "border-sky-200 bg-sky-50 text-sky-700" },
  { value: "نشط", style: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  { value: "مشغول", style: "border-amber-200 bg-amber-50 text-amber-700" },
  { value: "متوقف", style: "border-rose-200 bg-rose-50 text-rose-700" },
];

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    try {
      const savedMembers = localStorage.getItem("mohamed-os-team");
      const savedTasks = localStorage.getItem("mohamed-os-tasks");

      if (savedMembers) {
        const parsed = JSON.parse(savedMembers);
        if (Array.isArray(parsed)) setMembers(parsed);
      }

      if (savedTasks) {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) setTasks(parsed);
      }
    } catch {
      console.error("تعذر تحميل بيانات الفريق والمهام");
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("mohamed-os-team", JSON.stringify(members));
    }
  }, [members, loaded]);

  function addMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !role.trim()) return;

    const newMember: Member = {
      id: Date.now(),
      name: name.trim(),
      role: role.trim(),
      specialty: specialty.trim(),
      status: "متاح",
      description: description.trim(),
    };

    setMembers((current) => [...current, newMember]);

    addActivity(
      "إضافة عضو",
      `تمت إضافة العضو: ${newMember.name} بدور ${newMember.role}`,
      "team",
      newMember.id
    );

    setName("");
    setRole("");
    setSpecialty("");
    setDescription("");
    setShowForm(false);
  }

  function updateStatus(id: number, status: string) {
    const member = members.find((item) => item.id === id);
    if (!member || member.status === status) return;

    const oldStatus = member.status;

    setMembers((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );

    addActivity(
      "تغيير حالة عضو",
      `تم تغيير حالة ${member.name} من ${oldStatus} إلى ${status}`,
      "team",
      id
    );
  }

  function deleteMember(id: number) {
    const member = members.find((item) => item.id === id);
    if (!member) return;

    if (!window.confirm(`هل تريد حذف العضو ${member.name}؟`)) return;

    setMembers((current) => current.filter((item) => item.id !== id));

    addActivity(
      "حذف عضو",
      `تم حذف العضو: ${member.name}`,
      "team",
      id
    );
  }

  if (!loaded) {
    return (
      <main dir="rtl" className="p-10 text-center">
        جاري تحميل بيانات الفريق...
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white px-5 py-5 md:px-8">
        <Link href="/" className="text-sm font-bold text-slate-500">
          ← لوحة التحكم
        </Link>
        <h1 className="mt-3 text-2xl font-black">فريق الذكاء الاصطناعي</h1>
        <p className="mt-1 text-sm text-slate-500">
          إدارة أعضاء الفريق وتخصصاتهم وحالة عملهم.
        </p>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-5 md:p-8">
        <section className="rounded-3xl bg-slate-900 p-7 text-white">
          <p className="text-sm text-slate-300">Mohamed OS · AI Team</p>
          <h2 className="mt-2 text-3xl font-black">فريق واحد. مهام واضحة.</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            أنشئ أعضاء فريقك وحدد مسؤولية كل عضو وتابع حالة العمل.
          </p>

          <Link
            href="/team/tasks"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 font-bold text-white transition hover:bg-blue-600"
          >
            <span>متابعة مهام الفريق</span>
            <span>←</span>
          </Link>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-xs text-slate-500">إجمالي الأعضاء</p>
            <p className="mt-2 text-3xl font-black">{members.length}</p>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-xs text-slate-500">نشطون</p>
            <p className="mt-2 text-3xl font-black">
              {members.filter((m) => m.status === "نشط").length}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-xs text-slate-500">متاحون</p>
            <p className="mt-2 text-3xl font-black">
              {members.filter((m) => m.status === "متاح").length}
            </p>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <p className="text-xs text-slate-500">مشغولون</p>
            <p className="mt-2 text-3xl font-black">
              {members.filter((m) => m.status === "مشغول").length}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">أعضاء الفريق</h2>
              <p className="mt-1 text-sm text-slate-500">
                يمكنك إضافة أعضاء وتعديل حالاتهم ومتابعة تكليفاتهم.
              </p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white"
            >
              + إضافة عضو
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={addMember}
              className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4"
            >
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم العضو"
                required
                className="w-full rounded-xl border bg-white px-4 py-3"
              />
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="الدور الوظيفي"
                required
                className="w-full rounded-xl border bg-white px-4 py-3"
              />
              <input
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="التخصص"
                className="w-full rounded-xl border bg-white px-4 py-3"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="وصف مسؤوليات العضو"
                rows={3}
                className="w-full rounded-xl border bg-white px-4 py-3"
              />
              <button className="rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white">
                حفظ العضو
              </button>
            </form>
          )}

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {members.map((member) => {
              const currentStatus =
                statuses.find((s) => s.value === member.status) ?? statuses[0];

              const memberTasks = tasks.filter(
                (task) => task.assignedTo === member.id
              );

              const completedTasks = memberTasks.filter(
                (task) => task.status === "مكتمل"
              ).length;

              return (
                <article
                  key={member.id}
                  className="rounded-2xl border border-slate-200 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-extrabold">{member.name}</h3>
                      <p className="mt-1 text-xs text-blue-700">{member.role}</p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-2 text-xs font-bold ${currentStatus.style}`}
                    >
                      {member.status}
                    </span>
                  </div>

                  <p className="mt-4 text-sm font-bold">{member.specialty}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {member.description}
                  </p>

                  <div className="mt-4 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-600">المهام المسندة</span>
                      <span className="font-black text-slate-900">
                        {completedTasks} / {memberTasks.length} مكتملة
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t pt-4">
                    <p className="mb-3 text-xs font-bold text-slate-500">
                      تغيير حالة العضو
                    </p>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {statuses.map((status) => (
                        <button
                          key={status.value}
                          type="button"
                          onClick={() => updateStatus(member.id, status.value)}
                          aria-pressed={member.status === status.value}
                          className={`rounded-xl border px-2 py-3 text-sm font-bold transition ${
                            member.status === status.value
                              ? `${status.style} ring-2 ring-slate-300`
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {status.value}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => deleteMember(member.id)}
                      className="mt-4 rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                    >
                      حذف العضو
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · فريق الذكاء الاصطناعي · 0.7
        </footer>
      </div>
    </main>
  );
}
