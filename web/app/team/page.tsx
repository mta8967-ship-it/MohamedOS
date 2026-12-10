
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

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mohamed-os-team");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMembers(parsed);
      }
    } catch {
      console.error("تعذر تحميل أعضاء الفريق");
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

    setMembers((current) => [
      ...current,
      {
        id: Date.now(),
        name: name.trim(),
        role: role.trim(),
        specialty: specialty.trim(),
        status: "متاح",
        description: description.trim(),
      },
    ]);

    setName("");
    setRole("");
    setSpecialty("");
    setDescription("");
    setShowForm(false);
  }

  function updateStatus(id: number, status: string) {
    setMembers((current) =>
      current.map((member) =>
        member.id === id ? { ...member, status } : member
      )
    );
  }

  function deleteMember(id: number) {
    if (!window.confirm("هل تريد حذف هذا العضو؟")) return;
    setMembers((current) => current.filter((member) => member.id !== id));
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
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">أعضاء الفريق</h2>
              <p className="mt-1 text-sm text-slate-500">
                يمكنك إضافة أعضاء وتعديل حالاتهم.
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
            <form onSubmit={addMember} className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4">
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
            {members.map((member) => (
              <article key={member.id} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold">{member.name}</h3>
                    <p className="mt-1 text-xs text-blue-700">{member.role}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                    {member.status}
                  </span>
                </div>

                <p className="mt-4 text-sm font-bold">{member.specialty}</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {member.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                  <select
                    value={member.status}
                    onChange={(e) => updateStatus(member.id, e.target.value)}
                    className="rounded-lg border bg-white px-3 py-2 text-sm"
                  >
                    <option>متاح</option>
                    <option>نشط</option>
                    <option>مشغول</option>
                    <option>متوقف</option>
                  </select>
                  <button
                    onClick={() => deleteMember(member.id)}
                    className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600"
                  >
                    حذف العضو
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Mohamed OS · فريق الذكاء الاصطناعي · 0.6
        </footer>
      </div>
    </main>
  );
}
