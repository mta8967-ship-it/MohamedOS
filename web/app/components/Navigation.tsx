
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navigation = [
  { label: "الرئيسية", href: "/" },
  { label: "المشاريع", href: "/projects" },
  { label: "مركز الأعمال", href: "/work" },
  { label: "الفريق", href: "/team" },
  { label: "مهام الفريق", href: "/team/tasks" },
  { label: "النشاط", href: "/activity" },
  { label: "🧠 المساعد الذكي", href: "/assistant" },
];

export default function Navigation() {
  const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("mohamedos-theme");
    const enabled = savedTheme === "dark";

    setDarkMode(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    setReady(true);
  }, []);

  function toggleTheme() {
    const nextMode = !darkMode;

    setDarkMode(nextMode);
    document.documentElement.classList.toggle("dark", nextMode);
    localStorage.setItem("mohamedos-theme", nextMode ? "dark" : "light");
  }

  return (
    <nav className="flex flex-wrap items-center gap-2">
      {navigation.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href ||
              pathname.startsWith(item.href + "/");

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-bold transition ${
              active
                ? "bg-blue-600 text-white shadow-sm"
                : "text-gray-700 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            {item.label}
          </Link>
        );
      })}

      <button
        type="button"
        onClick={toggleTheme}
        disabled={!ready}
        aria-label={darkMode ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}
        className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-2 text-sm font-bold text-gray-800 transition hover:bg-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
      >
        {darkMode ? "☀️ الوضع النهاري" : "🌙 الوضع الليلي"}
      </button>
    </nav>
  );
}
