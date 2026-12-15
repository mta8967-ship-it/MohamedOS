"use client";

import { useEffect, useState } from "react";
import { addActivity } from "../../lib/activity";

type Message = {
  role: "user" | "assistant";
  text: string;
};

type MemoryFact = {
  id: string;
  category: string;
  subject: string;
  content: string;
  updatedAt: string;
};

type Memory = {
  userName: string;
  facts: MemoryFact[];
};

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
  assignedTo?: number | null;
  description?: string;
  priority?: string;
  dueDate?: string;
};

type TeamMember = {
  id: number;
  name: string;
  role: string;
  specialty?: string;
  status?: string;
  description?: string;
};

type PendingAction = {
  title: string;
  description: string;
  projectId: number;
  projectName: string;
  priority: string;
  dueDate: string;
  assignedTo: number | null;
  memberName: string;
};

type PendingTaskEdit = {
  kind:
    | "status"
    | "assign"
    | "delete"
    | "description"
    | "priority"
    | "dueDate";
  taskId: number;
  taskTitle: string;
  projectName: string;
  newStatus?: string;
  memberId?: number;
  memberName?: string;
  newValue?: string;
};

type IncomingMemoryUpdate = {
  category: string;
  subject: string;
  content: string;
};

type AssistantAction =
  | {
      type: "add_task";
      title: string;
      projectName: string;
      description?: string;
      priority?: string;
      dueDate?: string;
      memberName?: string;
    }
  | {
      type: "edit_task";
      taskTitle: string;
      field:
        | "status"
        | "assign"
        | "delete"
        | "description"
        | "priority"
        | "dueDate"
        | "due_date";
      value?: string;
    }
  | {
      type: "list_tasks";
      filter: "all" | "open" | "overdue" | "upcoming";
    }
  | null;

const CHAT_KEY = "mohamed-os-assistant-chat";
const MEMORY_KEY = "mohamed-os-permanent-memory";
const TASKS_KEY = "mohamed-os-tasks";
const PROJECTS_KEY = "mohamed-os-projects";
const TEAM_KEY = "mohamed-os-team";

const ALLOWED_MEMORY_CATEGORIES = [
  "العمل",
  "الدراسة",
  "المشروعات",
  "الأهداف",
  "التفضيلات",
  "معلومات عامة",
];

const welcome: Message = {
  role: "assistant",
  text: "أهلًا بك! أنا مساعد Mohamed OS. أقدر أساعدك في مشاريعك ومهامك ودراستك وعملك.",
};

const TASK_FIELD_PATTERN =
  /(وصف المهمة|وصفها|الوصف|الأولوية|الاولوية|موعد التسليم|تاريخ التسليم|التسليم|العضو المسؤول|المسؤول عنها|المسؤول|العضو)\s*[:：]?\s*/gu;

function readLocalData<T = any>(key: string): T[] {
  try {
    const value = localStorage.getItem(key);
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeArabicText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[：:،,؛;.!؟?()[\]{}"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// ترحيل شكل الذاكرة القديم إلى الشكل الجديد
function migrateMemory(raw: any): Memory {
  const userName =
    typeof raw?.userName === "string" ? raw.userName : "";

  const rawFacts: unknown[] = Array.isArray(raw?.facts)
    ? raw.facts.slice(0, 200)
    : [];

  const facts: MemoryFact[] = rawFacts
    .map((fact: unknown, index: number): MemoryFact | null => {
      if (typeof fact === "string" && fact.trim()) {
        return {
          id: `legacy-${index}-${Date.now()}`,
          category: "معلومات عامة",
          subject: `معلومة محفوظة ${index + 1}`,
          content: fact.trim(),
          updatedAt: new Date().toISOString(),
        };
      }

      if (
        fact !== null &&
        typeof fact === "object" &&
        "content" in fact &&
        "category" in fact
      ) {
        const item = fact as Record<string, unknown>;

        if (
          typeof item.content !== "string" ||
          typeof item.category !== "string"
        ) {
          return null;
        }

        return {
          id:
            typeof item.id === "string"
              ? item.id
              : `memory-${index}-${Date.now()}`,
          category: ALLOWED_MEMORY_CATEGORIES.includes(item.category)
            ? item.category
            : "معلومات عامة",
          subject:
            typeof item.subject === "string" && item.subject.trim()
              ? item.subject.trim()
              : `معلومة محفوظة ${index + 1}`,
          content: item.content.trim(),
          updatedAt:
            typeof item.updatedAt === "string"
              ? item.updatedAt
              : new Date().toISOString(),
        };
      }

      return null;
    })
    .filter(
      (fact: MemoryFact | null): fact is MemoryFact => fact !== null
    );

  return { userName, facts };
}

function mergeMemoryUpdates(
  currentMemory: Memory,
  updates: IncomingMemoryUpdate[]
): Memory {
  const nextFacts = [...currentMemory.facts];

  updates.slice(0, 5).forEach((update) => {
    if (
      !update ||
      !ALLOWED_MEMORY_CATEGORIES.includes(update.category) ||
      typeof update.subject !== "string" ||
      typeof update.content !== "string"
    ) {
      return;
    }

    const subject = update.subject.trim();
    const content = update.content.trim();

    if (
      !subject ||
      !content ||
      subject.length > 80 ||
      content.length > 300
    ) {
      return;
    }

    const existingIndex = nextFacts.findIndex(
      (fact) =>
        fact.category === update.category &&
        normalizeArabicText(fact.subject) ===
          normalizeArabicText(subject)
    );

    const updatedFact: MemoryFact = {
      id:
        existingIndex >= 0
          ? nextFacts[existingIndex].id
          : `memory-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      category: update.category,
      subject,
      content,
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      nextFacts[existingIndex] = updatedFact;
    } else {
      nextFacts.push(updatedFact);
    }
  });

  return {
    ...currentMemory,
    facts: nextFacts.slice(-200),
  };
}

function extractTaskFields(source: string) {
  const matches = [...source.matchAll(TASK_FIELD_PATTERN)];

  const projectName = source
    .slice(0, matches[0]?.index ?? source.length)
    .trim();

  const fields: Record<string, string> = {};

  matches.forEach((match, index) => {
    const label = match[1];
    const start = (match.index ?? 0) + match[0].length;
    const nextMatch = matches[index + 1];
    const end = nextMatch?.index ?? source.length;
    const value = source.slice(start, end).trim();

    if (["وصف المهمة", "وصفها", "الوصف"].includes(label)) {
      fields.description = value;
    } else if (["الأولوية", "الاولوية"].includes(label)) {
      fields.priority = value;
    } else if (
      ["موعد التسليم", "تاريخ التسليم", "التسليم"].includes(label)
    ) {
      fields.dueDate = value;
    } else if (
      ["العضو المسؤول", "المسؤول عنها", "المسؤول", "العضو"].includes(label)
    ) {
      fields.memberName = value;
    }
  });

  return { projectName, fields };
}

function normalizePriority(value: string): string | null {
  const normalized = normalizeArabicText(value);

  if (["عاجلة", "عاجل", "حرجة", "مرتفع جدا"].includes(normalized)) {
    return "عاجلة";
  }

  if (["عالية", "عالي", "مرتفع", "high"].includes(normalized)) {
    return "عالية";
  }

  if (["متوسطة", "متوسط", "عادي", "medium"].includes(normalized)) {
    return "متوسطة";
  }

  if (["منخفضة", "منخفض", "قليلة", "low"].includes(normalized)) {
    return "منخفضة";
  }

  return null;
}

function normalizeDueDate(value: string): string | null {
  const input = value.trim();

  if (!input) return "";

  let normalized = input;

  const dmyMatch = input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (dmyMatch) {
    normalized = `${dmyMatch[3]}-${dmyMatch[2].padStart(
      2,
      "0"
    )}-${dmyMatch[1].padStart(2, "0")}`;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return null;
  }

  const [year, month, day] = normalized.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return normalized;
}

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
  if (!date) return "غير محدد";

  const parsed = normalizeDueDate(date);
  if (!parsed) return date;

  const [year, month, day] = parsed.split("-");
  return `${day}/${month}/${year}`;
}

function normalizeTaskStatus(value: string): string | null {
  const normalized = normalizeArabicText(value);

  if (
    ["قادم", "قادمة", "جديد", "جديدة", "لم تبدأ", "لم يبدا"].includes(
      normalized
    )
  ) {
    return "قادم";
  }

  if (
    [
      "قيد التنفيذ",
      "جاري",
      "جاري التنفيذ",
      "تحت التنفيذ",
      "يتم تنفيذها",
    ].includes(normalized)
  ) {
    return "قيد التنفيذ";
  }

  if (
    ["مكتمل", "مكتملة", "منتهي", "منتهية", "انتهت"].includes(
      normalized
    )
  ) {
    return "مكتمل";
  }

  return null;
}

function getStatusLabel(status: string): string {
  if (normalizeTaskStatus(status) === "مكتمل") return "مكتملة";
  if (normalizeTaskStatus(status) === "قيد التنفيذ") return "قيد التنفيذ";
  return "قادمة";
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [memory, setMemory] = useState<Memory>({
    userName: "",
    facts: [],
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  const [pendingAction, setPendingAction] =
    useState<PendingAction | null>(null);

  const [pendingEditAction, setPendingEditAction] =
    useState<PendingTaskEdit | null>(null);

  useEffect(() => {
    try {
      const chat = localStorage.getItem(CHAT_KEY);
      const savedMemory = localStorage.getItem(MEMORY_KEY);

      if (chat) {
        const parsed = JSON.parse(chat);
        if (Array.isArray(parsed) && parsed.length) {
          setMessages(parsed);
        }
      }

      if (savedMemory) {
        const parsed = JSON.parse(savedMemory);
        setMemory(migrateMemory(parsed));
      }
    } catch (error) {
      console.error("Loading error:", error);
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      localStorage.setItem(CHAT_KEY, JSON.stringify(messages));
    }
  }, [messages, ready]);

  useEffect(() => {
    if (ready) {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
    }
  }, [memory, ready]);

  function saveMemory(next: Memory) {
    setMemory(next);

    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
    } catch (error) {
      console.error("Memory saving error:", error);
    }
  }

  function newConversation() {
    if (loading) return;

    setMessages([welcome]);
    setInput("");
    setPendingAction(null);
    setPendingEditAction(null);
    localStorage.removeItem(CHAT_KEY);
  }

  function deleteFact(index: number) {
    saveMemory({
      ...memory,
      facts: memory.facts.filter((_, i) => i !== index),
    });
  }

  function clearMemory() {
    if (!window.confirm("هل تريد حذف كل المعلومات المحفوظة؟")) return;
    saveMemory({ userName: "", facts: [] });
  }

  function addAssistantMessage(text: string) {
    setMessages((previous) => [
      ...previous,
      { role: "assistant", text },
    ]);
  }

  function findUniqueTask(taskTitle: string): Task | null {
    const tasks: Task[] = readLocalData(TASKS_KEY);
    const normalizedTitle = normalizeArabicText(taskTitle);

    const matchingTasks = tasks.filter(
      (task) =>
        normalizeArabicText(task.title) === normalizedTitle
    );

    if (matchingTasks.length === 0) {
      addAssistantMessage(`لم أجد مهمة باسم "${taskTitle}".`);
      return null;
    }

    if (matchingTasks.length > 1) {
      addAssistantMessage(
        "وجدت أكثر من مهمة بنفس الاسم. حدّد المشروع أو استخدم اسمًا أوضح حتى لا أعدّل المهمة الخطأ."
      );
      return null;
    }

    return matchingTasks[0];
  }

  function getProjectName(projectId: number | null): string {
    const projects: Project[] = readLocalData(PROJECTS_KEY);

    const project = projects.find(
      (item) => Number(item.id) === Number(projectId)
    );

    return project?.name || "بدون مشروع";
  }

  function findUniqueMember(memberName: string): {
    member: TeamMember | null;
    error: string | null;
  } {
    const team: TeamMember[] = readLocalData(TEAM_KEY);
    const normalizedName = normalizeArabicText(memberName);

    if (
      !normalizedName ||
      ["بدون مسؤول", "بدون", "لا يوجد", "غير محدد"].includes(
        normalizedName
      )
    ) {
      return { member: null, error: null };
    }

    const matchingMembers = team.filter(
      (member) =>
        normalizeArabicText(member.name || "") === normalizedName ||
        normalizeArabicText(member.role || "") === normalizedName
    );

    if (matchingMembers.length === 0) {
      const availableMembers = team
        .map((member) => `${member.name} (${member.role})`)
        .filter(Boolean);

      return {
        member: null,
        error: `لم أجد عضوًا باسم "${memberName}". الأعضاء المسجلون: ${
          availableMembers.length
            ? availableMembers.join("، ")
            : "لا يوجد أعضاء مسجلون"
        }`,
      };
    }

    if (matchingMembers.length > 1) {
      return {
        member: null,
        error: `وجدت أكثر من عضو مطابق لـ "${memberName}". استخدم الاسم الكامل للعضو.`,
      };
    }

    return { member: matchingMembers[0], error: null };
  }  function confirmAddTask() {
    if (!pendingAction) return;

    const projects: Project[] = readLocalData(PROJECTS_KEY);
    const tasks: Task[] = readLocalData(TASKS_KEY);
    const team: TeamMember[] = readLocalData(TEAM_KEY);

    const projectStillExists = projects.some(
      (project) => Number(project.id) === pendingAction.projectId
    );

    if (!projectStillExists) {
      addAssistantMessage(
        "لم أتمكن من الحفظ لأن المشروع لم يعد موجودًا. أعد اختيار المشروع."
      );
      setPendingAction(null);
      return;
    }

    if (
      pendingAction.assignedTo !== null &&
      !team.some(
        (member) => Number(member.id) === pendingAction.assignedTo
      )
    ) {
      addAssistantMessage(
        "العضو المسؤول لم يعد موجودًا في الفريق. لم يتم حفظ المهمة."
      );
      setPendingAction(null);
      return;
    }

    const newTask: Task = {
      id: Date.now(),
      title: pendingAction.title,
      description: pendingAction.description,
      category: "مهمة مشروع",
      status: "قادم",
      priority: pendingAction.priority,
      dueDate: pendingAction.dueDate,
      projectId: pendingAction.projectId,
      assignedTo: pendingAction.assignedTo,
    };

    const updatedTasks = [...tasks, newTask];

    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(updatedTasks));
    } catch (error) {
      console.error("Task saving error:", error);
      addAssistantMessage("حدث خطأ أثناء حفظ المهمة. لم يتم تأكيد إضافتها.");
      return;
    }

    try {
      addActivity(
        "إضافة مهمة",
        `تمت إضافة المهمة: ${newTask.title} إلى مشروع ${pendingAction.projectName} | الأولوية: ${newTask.priority} | المسؤول: ${pendingAction.memberName}`,
        "task",
        newTask.id
      );
    } catch (error) {
      console.error("Activity logging error:", error);
    }

    addAssistantMessage(
      `تمت إضافة المهمة بنجاح:\n${newTask.title}\nالمشروع: ${pendingAction.projectName}\nالوصف: ${newTask.description || "بدون وصف"}\nالأولوية: ${newTask.priority}\nتاريخ التسليم: ${newTask.dueDate || "غير محدد"}\nالمسؤول: ${pendingAction.memberName}\nالحالة: قادم`
    );

    setPendingAction(null);
  }

  function cancelPendingAction() {
    setPendingAction(null);
    addAssistantMessage("تم إلغاء إضافة المهمة. لم يتم تغيير أي بيانات.");
  }

  // تأكيد تنفيذ التعديلات والحذف
  function confirmTaskEdit() {
    if (!pendingEditAction) return;

    const tasks: Task[] = readLocalData(TASKS_KEY);
    const team: TeamMember[] = readLocalData(TEAM_KEY);

    const taskIndex = tasks.findIndex(
      (task) => Number(task.id) === pendingEditAction.taskId
    );

    if (taskIndex === -1) {
      addAssistantMessage(
        "المهمة لم تعد موجودة. لم يتم تنفيذ العملية."
      );
      setPendingEditAction(null);
      return;
    }

    const updatedTasks = [...tasks];
    const task = updatedTasks[taskIndex];

    if (pendingEditAction.kind === "delete") {
      const confirmed = window.confirm(
        `هل أنت متأكد من حذف المهمة "${task.title}" نهائيًا؟`
      );

      if (!confirmed) {
        addAssistantMessage(
          "تم إلغاء الحذف. المهمة ما زالت موجودة ولم يتم تغيير أي بيانات."
        );
        setPendingEditAction(null);
        return;
      }

      updatedTasks.splice(taskIndex, 1);
    } else if (pendingEditAction.kind === "status") {
      updatedTasks[taskIndex] = {
        ...task,
        status: pendingEditAction.newStatus!,
      };
    } else if (pendingEditAction.kind === "assign") {
      const member = team.find(
        (item) => Number(item.id) === pendingEditAction.memberId
      );

      if (!member) {
        addAssistantMessage(
          "عضو الفريق لم يعد موجودًا. لم يتم تنفيذ الإسناد."
        );
        setPendingEditAction(null);
        return;
      }

      updatedTasks[taskIndex] = {
        ...task,
        assignedTo: pendingEditAction.memberId!,
      };
    } else if (pendingEditAction.kind === "description") {
      updatedTasks[taskIndex] = {
        ...task,
        description: pendingEditAction.newValue || "",
      };
    } else if (pendingEditAction.kind === "priority") {
      updatedTasks[taskIndex] = {
        ...task,
        priority: pendingEditAction.newValue!,
      };
    } else if (pendingEditAction.kind === "dueDate") {
      updatedTasks[taskIndex] = {
        ...task,
        dueDate: pendingEditAction.newValue || "",
      };
    }

    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(updatedTasks));
    } catch (error) {
      console.error("Task saving error:", error);
      addAssistantMessage(
        "حدث خطأ أثناء حفظ التعديل. لم أتمكن من تأكيد تنفيذ العملية."
      );
      setPendingEditAction(null);
      return;
    }

    const actionLabels: Record<string, string> = {
      delete: "حذف مهمة",
      status: "تغيير حالة مهمة",
      assign: "إسناد مهمة",
      description: "تعديل وصف مهمة",
      priority: "تعديل أولوية مهمة",
      dueDate: "تعديل موعد تسليم مهمة",
    };

    let details = "";

    switch (pendingEditAction.kind) {
      case "delete":
        details = `تم حذف المهمة: ${pendingEditAction.taskTitle}`;
        break;
      case "status":
        details = `تم تغيير حالة ${pendingEditAction.taskTitle} إلى ${pendingEditAction.newStatus}`;
        break;
      case "assign":
        details = `تم إسناد ${pendingEditAction.taskTitle} إلى ${pendingEditAction.memberName}`;
        break;
      case "description":
        details = `تم تعديل وصف المهمة ${pendingEditAction.taskTitle}`;
        break;
      case "priority":
        details = `تم تغيير أولوية ${pendingEditAction.taskTitle} إلى ${pendingEditAction.newValue}`;
        break;
      case "dueDate":
        details = `تم تغيير موعد تسليم ${pendingEditAction.taskTitle} إلى ${formatDate(pendingEditAction.newValue || "")}`;
        break;
    }

    try {
      addActivity(
        actionLabels[pendingEditAction.kind],
        `${details} | المشروع: ${pendingEditAction.projectName}`,
        "task",
        pendingEditAction.taskId
      );
    } catch (error) {
      console.error("Activity logging error:", error);
    }

    let result = "تم تنفيذ العملية بنجاح.";

    switch (pendingEditAction.kind) {
      case "delete":
        result = "تم حذف المهمة بنجاح.";
        break;
      case "status":
        result = `تم تغيير حالة المهمة إلى: ${pendingEditAction.newStatus}`;
        break;
      case "assign":
        result = `تم إسناد المهمة إلى: ${pendingEditAction.memberName}`;
        break;
      case "description":
        result = "تم تحديث وصف المهمة بنجاح.";
        break;
      case "priority":
        result = `تم تغيير الأولوية إلى: ${pendingEditAction.newValue}`;
        break;
      case "dueDate":
        result = `تم تحديث موعد التسليم إلى: ${formatDate(pendingEditAction.newValue || "")}`;
        break;
    }

    addAssistantMessage(
      `${result}\nالمهمة: ${pendingEditAction.taskTitle}\nالمشروع: ${pendingEditAction.projectName}`
    );

    setPendingEditAction(null);
  }

  function cancelTaskEdit() {
    setPendingEditAction(null);
    addAssistantMessage(
      "تم إلغاء العملية. لم يتم تغيير أي بيانات."
    );
  }

  function showTaskList(
    mode: "all" | "open" | "overdue" | "upcoming"
  ) {
    const tasks: Task[] = readLocalData(TASKS_KEY);
    const today = getLocalDateString();

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 7);
    const nextWeek = getLocalDateString(endDate);

    const filtered = tasks.filter((task) => {
      const status = normalizeTaskStatus(task.status);

      if (mode === "all") return true;

      if (mode === "open") {
        return status !== "مكتمل";
      }

      if (!task.dueDate || status === "مكتمل") return false;

      const dueDate = normalizeDueDate(task.dueDate);
      if (!dueDate) return false;

      if (mode === "overdue") {
        return dueDate < today;
      }

      return dueDate >= today && dueDate <= nextWeek;
    });

    if (filtered.length === 0) {
      const emptyMessages: Record<typeof mode, string> = {
        all: "لا توجد مهام مسجلة حاليًا.",
        open: "لا توجد مهام مفتوحة حاليًا.",
        overdue: "ممتاز! لا توجد مهام متأخرة مسجلة حاليًا.",
        upcoming: "لا توجد مهام مستحقة خلال الأيام السبعة القادمة.",
      };

      addAssistantMessage(emptyMessages[mode]);
      return;
    }

    const projects: Project[] = readLocalData(PROJECTS_KEY);
    const team: TeamMember[] = readLocalData(TEAM_KEY);

    const sortedTasks = [...filtered].sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });

    const lines = sortedTasks.map((task, index) => {
      const project = projects.find(
        (item) => Number(item.id) === Number(task.projectId)
      );

      const member = team.find(
        (item) => Number(item.id) === Number(task.assignedTo)
      );

      return `${index + 1}. ${task.title}
المشروع: ${project?.name || "بدون مشروع"}
التسليم: ${formatDate(task.dueDate || "")}
الأولوية: ${task.priority || "متوسطة"}
الحالة: ${getStatusLabel(task.status)}
المسؤول: ${member?.name || "غير محدد"}`;
    });

    const titles: Record<typeof mode, string> = {
      all: "كل المهام",
      open: "المهام المفتوحة",
      overdue: "المهام المتأخرة",
      upcoming: "المهام المستحقة خلال 7 أيام",
    };

    addAssistantMessage(
      `${titles[mode]} (${filtered.length}):\n\n${lines.join("\n\n")}`
    );
  }

  function showProjectTasks(requestedProject: string) {
    const projects: Project[] = readLocalData(PROJECTS_KEY);
    const tasks: Task[] = readLocalData(TASKS_KEY);
    const team: TeamMember[] = readLocalData(TEAM_KEY);

    const matchingProjects = projects.filter(
      (project) =>
        normalizeArabicText(project.name) ===
        normalizeArabicText(requestedProject)
    );

    if (matchingProjects.length === 0) {
      addAssistantMessage(
        `لم أجد مشروعًا باسم "${requestedProject}".`
      );
      return;
    }

    if (matchingProjects.length > 1) {
      addAssistantMessage(
        "وجدت أكثر من مشروع بنفس الاسم. حدّد المشروع المقصود."
      );
      return;
    }

    const project = matchingProjects[0];

    const projectTasks = tasks.filter(
      (task) => Number(task.projectId) === Number(project.id)
    );

    if (projectTasks.length === 0) {
      addAssistantMessage(
        `لا توجد مهام مسجلة في مشروع ${project.name} حاليًا.`
      );
      return;
    }

    const lines = projectTasks.map((task, index) => {
      const member = team.find(
        (item) => Number(item.id) === Number(task.assignedTo)
      );

      return `${index + 1}. ${task.title}
الحالة: ${getStatusLabel(task.status)}
الأولوية: ${task.priority || "متوسطة"}
التسليم: ${formatDate(task.dueDate || "")}
المسؤول: ${member?.name || "غير محدد"}`;
    });

    addAssistantMessage(
      `مهام مشروع ${project.name} (${projectTasks.length}):\n\n${lines.join("\n\n")}`
    );
  }  function prepareAssistantAction(action: AssistantAction): boolean {
    if (!action || typeof action !== "object") return false;

    if (action.type === "list_tasks") {
      const allowedFilters = [
        "all",
        "open",
        "overdue",
        "upcoming",
      ];

      if (!allowedFilters.includes(action.filter)) {
        addAssistantMessage("نوع قائمة المهام المطلوبة غير معروف.");
        return true;
      }

      showTaskList(action.filter);
      return true;
    }

    if (action.type === "add_task") {
      const title =
        typeof action.title === "string" ? action.title.trim() : "";

      const projectName =
        typeof action.projectName === "string"
          ? action.projectName.trim()
          : "";

      if (!title || !projectName) {
        addAssistantMessage(
          "لم أستطع تحديد عنوان المهمة أو المشروع. اكتب لي اسم المهمة والمشروع بوضوح."
        );
        return true;
      }

      const projects: Project[] = readLocalData(PROJECTS_KEY);

      const matchingProjects = projects.filter(
        (project) =>
          normalizeArabicText(project.name) ===
          normalizeArabicText(projectName)
      );

      if (matchingProjects.length === 0) {
        addAssistantMessage(
          `لم أجد مشروعًا باسم "${projectName}". استخدم اسم مشروع موجودًا في Mohamed OS.`
        );
        return true;
      }

      if (matchingProjects.length > 1) {
        addAssistantMessage(
          `وجدت أكثر من مشروع باسم "${projectName}". حدّد المشروع المقصود.`
        );
        return true;
      }

      const priority = action.priority
        ? normalizePriority(action.priority)
        : "متوسطة";

      if (!priority) {
        addAssistantMessage(
          `الأولوية "${action.priority}" غير معروفة. استخدم عاجلة أو عالية أو متوسطة أو منخفضة.`
        );
        return true;
      }

      const dueDate = action.dueDate
        ? normalizeDueDate(action.dueDate)
        : "";

      if (dueDate === null) {
        addAssistantMessage(
          "تاريخ التسليم غير واضح. اكتب التاريخ بصيغة YYYY-MM-DD أو DD/MM/YYYY."
        );
        return true;
      }

      let assignedTo: number | null = null;
      let memberName = "بدون مسؤول";

      if (action.memberName?.trim()) {
        const result = findUniqueMember(action.memberName);

        if (result.error) {
          addAssistantMessage(result.error);
          return true;
        }

        if (result.member) {
          assignedTo = Number(result.member.id);
          memberName = result.member.name;
        }
      }

      const project = matchingProjects[0];

      setPendingAction({
        title,
        description: action.description?.trim() || "",
        projectId: Number(project.id),
        projectName: project.name,
        priority,
        dueDate,
        assignedTo,
        memberName,
      });

      return true;
    }

    if (action.type === "edit_task") {
      const taskTitle =
        typeof action.taskTitle === "string"
          ? action.taskTitle.trim()
          : "";

      if (!taskTitle) {
        addAssistantMessage(
          "لم أستطع تحديد المهمة المطلوب تعديلها. اذكر اسم المهمة."
        );
        return true;
      }

      const task = findUniqueTask(taskTitle);
      if (!task) return true;

      const field =
        action.field === "due_date" ? "dueDate" : action.field;

      if (field === "delete") {
        setPendingEditAction({
          kind: "delete",
          taskId: Number(task.id),
          taskTitle: task.title,
          projectName: getProjectName(task.projectId),
        });

        return true;
      }

      const value =
        typeof action.value === "string" ? action.value.trim() : "";

      if (field === "status") {
        const status = normalizeTaskStatus(value);

        if (!status) {
          addAssistantMessage(
            "الحالة غير معروفة. الحالات المتاحة: قادم، قيد التنفيذ، مكتمل."
          );
          return true;
        }

        setPendingEditAction({
          kind: "status",
          taskId: Number(task.id),
          taskTitle: task.title,
          projectName: getProjectName(task.projectId),
          newStatus: status,
        });

        return true;
      }

      if (field === "assign") {
        if (!value) {
          addAssistantMessage(
            "حدّد اسم عضو الفريق الذي تريد إسناد المهمة إليه."
          );
          return true;
        }

        const result = findUniqueMember(value);

        if (result.error) {
          addAssistantMessage(result.error);
          return true;
        }

        if (!result.member) {
          addAssistantMessage("لم يتم تحديد عضو مسؤول.");
          return true;
        }

        setPendingEditAction({
          kind: "assign",
          taskId: Number(task.id),
          taskTitle: task.title,
          projectName: getProjectName(task.projectId),
          memberId: Number(result.member.id),
          memberName: result.member.name,
        });

        return true;
      }

      if (field === "description") {
        setPendingEditAction({
          kind: "description",
          taskId: Number(task.id),
          taskTitle: task.title,
          projectName: getProjectName(task.projectId),
          newValue: value,
        });

        return true;
      }

      if (field === "priority") {
        const priority = normalizePriority(value);

        if (!priority) {
          addAssistantMessage(
            "الأولوية غير معروفة. استخدم عاجلة أو عالية أو متوسطة أو منخفضة."
          );
          return true;
        }

        setPendingEditAction({
          kind: "priority",
          taskId: Number(task.id),
          taskTitle: task.title,
          projectName: getProjectName(task.projectId),
          newValue: priority,
        });

        return true;
      }

      if (field === "dueDate") {
        const clearDate = [
          "غير محدد",
          "بدون موعد",
          "بدون تاريخ",
          "مسح الموعد",
        ].includes(normalizeArabicText(value));

        const dueDate = clearDate ? "" : normalizeDueDate(value);

        if (dueDate === null) {
          addAssistantMessage(
            "تاريخ التسليم غير صحيح. استخدم YYYY-MM-DD أو DD/MM/YYYY."
          );
          return true;
        }

        setPendingEditAction({
          kind: "dueDate",
          taskId: Number(task.id),
          taskTitle: task.title,
          projectName: getProjectName(task.projectId),
          newValue: dueDate,
        });

        return true;
      }

      addAssistantMessage(
        "نوع التعديل المطلوب غير مدعوم حاليًا. أستطيع تعديل الحالة أو المسؤول أو الوصف أو الأولوية أو موعد التسليم أو حذف المهمة."
      );

      return true;
    }

    return false;
  }

  async function sendMessage() {
    const text = input.trim();

    if (!text || loading) return;

    if (pendingAction || pendingEditAction) {
      addAssistantMessage(
        "لديك عملية تنتظر التأكيد. أكّدها أو ألغِها أولًا قبل طلب عملية أخرى."
      );
      return;
    }

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", text },
    ];

    let nextMemory: Memory = {
      ...memory,
      facts: [...memory.facts],
    };

    const nameMatch = text.match(
      /(?:أنا اسمي|انا اسمي|اسمي)\s+([\p{L}]+)/u
    );

    if (nameMatch) {
      nextMemory.userName = nameMatch[1];
    }

    const memorySaveMatch = text.match(
      /^(?:افتكر|احفظ|سجل في ذاكرتك)(?:\s+(?:في|ضمن)\s+(العمل|الدراسة|المشروعات|الأهداف|التفضيلات|معلومات عامة))?\s*(?:أن|إن)?\s*(.+)$/u
    );

    if (nameMatch) {
      saveMemory(nextMemory);
    }

    setMessages(updatedMessages);
    setInput("");

    // حفظ معلومة صريحة في التصنيف والعنوان المحددين
    if (memorySaveMatch) {
      const category = memorySaveMatch[1] || "معلومات عامة";
      const rawFact = memorySaveMatch[2].trim();
      const separatorIndex = rawFact.search(/[:：]/);
      const subject =
        separatorIndex >= 0
          ? rawFact.slice(0, separatorIndex).trim()
          : `معلومة ${Date.now()}`;
      const content =
        separatorIndex >= 0
          ? rawFact.slice(separatorIndex + 1).trim()
          : rawFact;

      if (!subject || !content || subject.length > 80 || content.length > 300) {
        addAssistantMessage(
          "لم أحفظ المعلومة. تأكد من كتابة عنوان ومحتوى واضحين (العنوان 80 حرفًا والمحتوى 300 حرف كحد أقصى)."
        );
        return;
      }

      const existingIndex = nextMemory.facts.findIndex(
        (fact) =>
          fact.category === category &&
          normalizeArabicText(fact.subject) === normalizeArabicText(subject)
      );

      const updatedFact: MemoryFact = {
        id:
          existingIndex >= 0
            ? nextMemory.facts[existingIndex].id
            : `manual-${Date.now()}`,
        category,
        subject,
        content,
        updatedAt: new Date().toISOString(),
      };

      if (existingIndex >= 0) {
        nextMemory.facts[existingIndex] = updatedFact;
      } else {
        nextMemory.facts.push(updatedFact);
      }

      nextMemory.facts = nextMemory.facts.slice(-200);
      saveMemory(nextMemory);
      addAssistantMessage(
        existingIndex >= 0
          ? `تم تحديث معلومة "${subject}" في الذاكرة.`
          : `تم حفظ معلومة "${subject}" ضمن تصنيف ${category}.`
      );
      return;
    }

    // تحديث معلومة موجودة بالعنوان
    const memoryUpdateMatch = text.match(
      /^(?:حدّث|حدث|عدّل|عدل)\s+(?:معلومة\s+)?(?:(?:في|ضمن)\s+(العمل|الدراسة|المشروعات|الأهداف|التفضيلات|معلومات عامة)\s+)?(.+?)\s+(?:إلى|الى)\s+(.+)$/u
    );

    if (memoryUpdateMatch) {
      const category = memoryUpdateMatch[1];
      const subject = memoryUpdateMatch[2].trim();
      const content = memoryUpdateMatch[3].trim();
      const matches = memory.facts
        .map((fact, index) => ({ fact, index }))
        .filter(
          ({ fact }) =>
            normalizeArabicText(fact.subject) === normalizeArabicText(subject) &&
            (!category || fact.category === category)
        );

      if (matches.length === 0) {
        addAssistantMessage(`لم أجد معلومة محفوظة بعنوان "${subject}".`);
        return;
      }
      if (matches.length > 1) {
        addAssistantMessage(
          `وجدت أكثر من معلومة بعنوان "${subject}". حدّد تصنيفها، مثل: حدّث في العمل ${subject} إلى ...`
        );
        return;
      }
      if (!content || content.length > 300) {
        addAssistantMessage("المحتوى الجديد فارغ أو أطول من 300 حرف.");
        return;
      }

      const next = { ...memory, facts: [...memory.facts] };
      const index = matches[0].index;
      next.facts[index] = {
        ...next.facts[index],
        content,
        updatedAt: new Date().toISOString(),
      };
      saveMemory(next);
      addAssistantMessage(`تم تحديث المعلومة "${subject}" بنجاح.`);
      return;
    }

    // حذف معلومة محددة بعد تأكيد المستخدم
    const memoryDeleteMatch = text.match(
      /^(?:احذف|امسح)\s+معلومة\s+(?:(?:في|من)\s+(العمل|الدراسة|المشروعات|الأهداف|التفضيلات|معلومات عامة)\s+)?(.+?)\s*[.!؟?]*$/u
    );

    if (memoryDeleteMatch) {
      const category = memoryDeleteMatch[1];
      const subject = memoryDeleteMatch[2].trim();
      const matches = memory.facts.filter(
        (fact) =>
          normalizeArabicText(fact.subject) === normalizeArabicText(subject) &&
          (!category || fact.category === category)
      );

      if (matches.length === 0) {
        addAssistantMessage(`لم أجد معلومة محفوظة بعنوان "${subject}".`);
        return;
      }
      if (matches.length > 1) {
        addAssistantMessage(
          `وجدت أكثر من معلومة بعنوان "${subject}". حدّد التصنيف حتى لا نحذف معلومة بالخطأ.`
        );
        return;
      }

      if (!window.confirm(`هل تريد حذف المعلومة "${matches[0].subject}" من الذاكرة؟`)) {
        addAssistantMessage("تم إلغاء الحذف. لم تتغير الذاكرة.");
        return;
      }

      saveMemory({
        ...memory,
        facts: memory.facts.filter((fact) => fact.id !== matches[0].id),
      });
      addAssistantMessage(`تم حذف المعلومة "${subject}" من الذاكرة.`);
      return;
    }    const normalizedText = normalizeArabicText(text);

    const projectTasksMatch = text.match(
      /(?:اعرض|اظهر|وريني|هات)\s+(?:لي\s+)?(?:كل\s+)?(?:مهام|المهام)\s+(?:مشروع|المشروع)\s+(.+?)\s*[.!؟?]*$/u
    );

    if (projectTasksMatch) {
      showProjectTasks(projectTasksMatch[1].trim());
      return;
    }

    if (
      /(?:اعرض|اظهر|وريني|هات|قائمة)\s+(?:لي\s+)?(?:كل\s+)?المهام\s+(?:المتأخرة|المتاخرة)/u.test(
        normalizedText
      ) ||
      normalizedText.includes("المهام المتاخره")
    ) {
      showTaskList("overdue");
      return;
    }

    if (
      /(?:اعرض|اظهر|وريني|هات|قائمة)\s+(?:لي\s+)?(?:كل\s+)?المهام\s+(?:القادمة|القادمه|القريبة|القريبه)/u.test(
        normalizedText
      ) ||
      normalizedText.includes("المهام القادمة")
    ) {
      showTaskList("upcoming");
      return;
    }

    if (
      /(?:اعرض|اظهر|وريني|هات|قائمة)\s+(?:لي\s+)?(?:كل\s+)?المهام\s+(?:المفتوحة|المفتوحه)/u.test(
        normalizedText
      )
    ) {
      showTaskList("open");
      return;
    }

    if (
      /^(?:اعرض|اظهر|وريني|هات|قائمة)\s+(?:لي\s+)?(?:كل\s+)?المهام\s*[.!؟?]*$/u.test(
        normalizedText
      )
    ) {
      showTaskList("all");
      return;
    }

    const deleteMatch = text.match(
      /^\s*(?:احذف|امسح|الغ|ألغِ)\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s*[.!؟?]?\s*$/u
    );

    if (deleteMatch) {
      const taskTitle = deleteMatch[1].trim();
      const task = findUniqueTask(taskTitle);
      if (!task) return;

      setPendingEditAction({
        kind: "delete",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
      });
      return;
    }

    const descriptionMatch = text.match(
      /(?:غيّر|غير|عدّل|عدل)\s+(?:وصف|الوصف)\s+(?:المهمة\s+)?(.+?)\s+(?:إلى|الى)\s+(.+)/u
    );

    if (descriptionMatch) {
      const task = findUniqueTask(descriptionMatch[1].trim());
      if (!task) return;

      setPendingEditAction({
        kind: "description",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newValue: descriptionMatch[2].trim(),
      });
      return;
    }

    let naturalStatusTask = "";
    let naturalStatusValue = "";

    const startTaskMatch = text.match(
      /^\s*ابدأ\s+تنفيذ\s+(?:المهمة\s+|مهمة\s+)?(.+?)\s*[.!؟?]*$/u
    );

    const setStatusMatch = text.match(
      /^\s*(?:خلّي|خلي|اجعل)\s+(?:المهمة\s+|مهمة\s+)?(.+?)\s+(قادم|قادمة|قيد التنفيذ|مكتمل|مكتملة)\s*[.!؟?]*$/u
    );

    const returnStatusMatch = text.match(
      /^\s*رجّع\s+(?:المهمة\s+|مهمة\s+)?(.+?)\s+(?:إلى|الى|لـ|ل)\s*(قادم|قادمة|قيد التنفيذ|مكتمل|مكتملة)\s*[.!؟?]*$/u
    );

    if (startTaskMatch) {
      naturalStatusTask = startTaskMatch[1].trim();
      naturalStatusValue = "قيد التنفيذ";
    } else if (setStatusMatch) {
      naturalStatusTask = setStatusMatch[1].trim();
      naturalStatusValue = setStatusMatch[2].trim();
    } else if (returnStatusMatch) {
      naturalStatusTask = returnStatusMatch[1].trim();
      naturalStatusValue = returnStatusMatch[2].trim();
    }

    if (naturalStatusTask) {
      const task = findUniqueTask(naturalStatusTask);
      if (!task) return;

      const status = normalizeTaskStatus(naturalStatusValue);

      if (!status) {
        addAssistantMessage(
          "الحالة غير معروفة. الحالات المتاحة: قادم، قيد التنفيذ، مكتمل."
        );
        return;
      }

      setPendingEditAction({
        kind: "status",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newStatus: status,
      });

      return;
    }

    const naturalPriorityMatch = text.match(
      /^(?:خلّي|خلي|اجعل)\s+(?:المهمة\s+|مهمة\s+)?(.+?)\s+(عاجلة|عاجل|عالية|عالي|متوسطة|متوسط|منخفضة|منخفض)\s*[.!؟?]*$/u
    );

    if (naturalPriorityMatch) {
      const task = findUniqueTask(naturalPriorityMatch[1].trim());
      if (!task) return;

      const priority = normalizePriority(naturalPriorityMatch[2]);

      if (!priority) {
        addAssistantMessage("الأولوية غير معروفة.");
        return;
      }

      setPendingEditAction({
        kind: "priority",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newValue: priority,
      });

      return;
    }

    const priorityMatch = text.match(
      /(?:غيّر|غير|عدّل|عدل)\s+(?:أولوية|الاولوية|الأولوية)\s+(?:المهمة\s+)?(.+?)\s+(?:إلى|الى)\s+(.+)/u
    );

    if (priorityMatch) {
      const task = findUniqueTask(priorityMatch[1].trim());
      if (!task) return;

      const priority = normalizePriority(priorityMatch[2].trim());

      if (!priority) {
        addAssistantMessage(
          "الأولوية غير معروفة. استخدم: عاجلة، عالية، متوسطة، منخفضة."
        );
        return;
      }

      setPendingEditAction({
        kind: "priority",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newValue: priority,
      });
      return;
    }

    const dueDateMatch = text.match(
      /(?:غيّر|غير|عدّل|عدل)\s+(?:موعد تسليم|موعد التسليم|تاريخ تسليم|تاريخ التسليم)\s+(?:المهمة\s+)?(.+?)\s+(?:إلى|الى)\s+(.+)/u
    );

    if (dueDateMatch) {
      const task = findUniqueTask(dueDateMatch[1].trim());
      if (!task) return;

      const dueDate = normalizeDueDate(dueDateMatch[2].trim());

      if (dueDate === null) {
        addAssistantMessage(
          "تاريخ التسليم غير صحيح.\nاكتبه بصيغة YYYY-MM-DD مثل 2026-12-20 أو DD/MM/YYYY مثل 20/12/2026."
        );
        return;
      }

      setPendingEditAction({
        kind: "dueDate",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newValue: dueDate,
      });
      return;
    }

    const statusMatch = text.match(
      /(?:غيّر|غير|عدّل|عدل)\s+حالة\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s+(?:إلى|الى)\s+(قادم|قادمة|قيد التنفيذ|مكتمل|مكتملة)/u
    );

    if (statusMatch) {
      const task = findUniqueTask(statusMatch[1].trim());
      if (!task) return;

      const status = normalizeTaskStatus(statusMatch[2]);

      if (!status) {
        addAssistantMessage(
          "الحالة غير معروفة. استخدم قادم أو قيد التنفيذ أو مكتمل."
        );
        return;
      }

      setPendingEditAction({
        kind: "status",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newStatus: status,
      });
      return;
    }

    const assignMatch = text.match(
      /^\s*(?:اسند|أسند|عيّن|عين|كلّف|كلف)\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s+(?:إلى|الى)\s+(.+?)\s*[.!؟?]?\s*$/u
    );

    if (assignMatch) {
      const task = findUniqueTask(assignMatch[1].trim());
      if (!task) return;

      const result = findUniqueMember(assignMatch[2].trim());

      if (result.error) {
        addAssistantMessage(result.error);
        return;
      }

      if (!result.member) {
        addAssistantMessage("لم يتم تحديد عضو مسؤول.");
        return;
      }

      setPendingEditAction({
        kind: "assign",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        memberId: Number(result.member.id),
        memberName: result.member.name,
      });
      return;
    }

    const addTaskMatch = text.match(
      /(?:محتاج\s+)?(?:عايز\s+)?(?:تضيف|ضيف|أضف|اضف|أنشئ|انشئ|اعمل)\s+مهمة\s+(?:اسمها\s+)?(.+?)\s+(?:لمشروع|في مشروع)\s+(.+)/u
    );

    if (addTaskMatch) {
      const taskTitle = addTaskMatch[1].trim();
      const extracted = extractTaskFields(addTaskMatch[2]);
      const projectName = extracted.projectName;
      const fields = extracted.fields;

      const projects: Project[] = readLocalData(PROJECTS_KEY);

      const matchingProjects = projects.filter(
        (item) =>
          normalizeArabicText(item.name) ===
          normalizeArabicText(projectName)
      );

      if (matchingProjects.length === 0) {
        addAssistantMessage(
          `لم أجد مشروعًا باسم "${projectName}". تأكد من كتابة اسم المشروع كما هو مسجل.`
        );
        return;
      }

      if (matchingProjects.length > 1) {
        addAssistantMessage(
          `وجدت أكثر من مشروع مطابق لـ "${projectName}". حدّد المشروع المقصود.`
        );
        return;
      }

      if (!taskTitle) {
        addAssistantMessage("اكتب عنوان المهمة أولًا.");
        return;
      }

      const priority = fields.priority
        ? normalizePriority(fields.priority)
        : "متوسطة";

      if (!priority) {
        addAssistantMessage(
          `الأولوية "${fields.priority}" غير معروفة.\nاستخدم واحدة من: عاجلة، عالية، متوسطة، منخفضة.`
        );
        return;
      }

      const dueDate = fields.dueDate
        ? normalizeDueDate(fields.dueDate)
        : "";

      if (dueDate === null) {
        addAssistantMessage(
          "تاريخ التسليم غير صحيح.\nاكتبه بصيغة YYYY-MM-DD مثل 2026-12-20 أو DD/MM/YYYY مثل 20/12/2026."
        );
        return;
      }

      let assignedTo: number | null = null;
      let memberName = "بدون مسؤول";

      if (fields.memberName) {
        const result = findUniqueMember(fields.memberName);

        if (result.error) {
          addAssistantMessage(result.error);
          return;
        }

        if (result.member) {
          assignedTo = Number(result.member.id);
          memberName = result.member.name;
        }
      }

      const project = matchingProjects[0];

      setPendingAction({
        title: taskTitle,
        description: fields.description || "",
        projectId: Number(project.id),
        projectName: project.name,
        priority,
        dueDate,
        assignedTo,
        memberName,
      });
      return;
    }

    setLoading(true);

    try {
      const projects = readLocalData(PROJECTS_KEY);
      const tasks = readLocalData(TASKS_KEY);
      const team = readLocalData(TEAM_KEY);

      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          messages: updatedMessages.slice(-30),
          memory: nextMemory,
          appContext: {
            projects,
            tasks,
            team,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "حدث خطأ في الاتصال.");
      }

      if (!data.reply) {
        throw new Error("المساعد لم يرجع ردًا.");
      }

      let finalReply = data.reply;

      if (Array.isArray(data.memoryUpdates) && data.memoryUpdates.length) {
        const updatedMemory = mergeMemoryUpdates(
          nextMemory,
          data.memoryUpdates
        );

        const oldMemoryJson = JSON.stringify(nextMemory.facts);
        const newMemoryJson = JSON.stringify(updatedMemory.facts);

        if (oldMemoryJson !== newMemoryJson) {
          saveMemory(updatedMemory);

          const savedSubjects = data.memoryUpdates
            .filter(
              (item: any) =>
                item &&
                ALLOWED_MEMORY_CATEGORIES.includes(item.category) &&
                typeof item.subject === "string" &&
                typeof item.content === "string" &&
                item.subject.trim() &&
                item.content.trim() &&
                item.subject.length <= 80 &&
                item.content.length <= 300
            )
            .slice(0, 5)
            .map((item: IncomingMemoryUpdate) => item.subject.trim());

          if (savedSubjects.length) {
            finalReply += `\n\n🧠 تم تحديث الذاكرة بمعلومات عن: ${savedSubjects.join("، ")}`;
          }
        }
      }

      const action = (data.action || null) as AssistantAction;

      if (
        action?.type === "list_tasks" ||
        action?.type === "add_task" ||
        action?.type === "edit_task"
      ) {
        const handled = prepareAssistantAction(action);

        if (!handled) {
          addAssistantMessage(finalReply);
        }

        return;
      }

      addAssistantMessage(finalReply);
    } catch (error) {
      console.error("Assistant error:", error);

      addAssistantMessage(
        error instanceof Error
          ? `حصل خطأ: ${error.message}`
          : "حدث خطأ غير معروف."
      );
    } finally {
      setLoading(false);
    }
  }  function getPendingEditDescription(): string {
    if (!pendingEditAction) return "";

    switch (pendingEditAction.kind) {
      case "delete":
        return "سيتم حذف المهمة نهائيًا بعد تأكيدك مرتين.";
      case "status":
        return `الحالة الجديدة: ${pendingEditAction.newStatus}`;
      case "assign":
        return `المسؤول الجديد: ${pendingEditAction.memberName}`;
      case "description":
        return `الوصف الجديد: ${pendingEditAction.newValue}`;
      case "priority":
        return `الأولوية الجديدة: ${pendingEditAction.newValue}`;
      case "dueDate":
        return `موعد التسليم الجديد: ${
          pendingEditAction.newValue
            ? formatDate(pendingEditAction.newValue)
            : "غير محدد"
        }`;
    }
  }

  const waitingForConfirmation =
    Boolean(pendingAction) || Boolean(pendingEditAction);

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "#f8fafc",
        padding: 24,
      }}
    >
      <div style={{ maxWidth: 900, margin: "auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h1>مساعد Mohamed OS</h1>
            <p style={{ color: "#94a3b8" }}>
              مساعدك الذكي لإدارة حياتك ومشروعاتك
            </p>
          </div>

          <button onClick={newConversation} disabled={loading}>
            محادثة جديدة
          </button>
        </header>

        <section
          style={{
            background: "#1e293b",
            padding: 18,
            borderRadius: 14,
            margin: "20px 0",
          }}
        >
          <h3>الذاكرة الدائمة</h3>
          <p>الاسم: {memory.userName || "غير محفوظ"}</p>
          <p>المعلومات المحفوظة: {memory.facts.length}</p>

          <p style={{ color: "#94a3b8", fontSize: 13, lineHeight: 1.8 }}>
            للحفظ: احفظ في العمل الوظيفة: أعمل مهندس جودة
            <br />
            للتحديث: حدّث معلومة الوظيفة إلى أعمل مهندس جودة أول
            <br />
            للحذف: احذف معلومة الوظيفة
          </p>

          {memory.facts.map((fact, index) => (
            <div
              key={fact.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                alignItems: "center",
                padding: 10,
                marginTop: 8,
                background: "#334155",
                borderRadius: 8,
              }}
            >
              <div style={{ flex: 1 }}>
                <small style={{ color: "#93c5fd" }}>
                  {fact.category} — {fact.subject}
                </small>
                <div style={{ marginTop: 4 }}>{fact.content}</div>
              </div>

              <button onClick={() => deleteFact(index)}>
                حذف
              </button>
            </div>
          ))}

          {(memory.userName || memory.facts.length > 0) && (
            <button onClick={clearMemory} disabled={loading}>
              حذف كل الذاكرة
            </button>
          )}
        </section>

        <section
          style={{
            background: "#1e293b",
            borderRadius: 14,
            padding: 18,
            minHeight: 350,
            maxHeight: "55vh",
            overflowY: "auto",
          }}
        >
          {messages.map((message, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                justifyContent:
                  message.role === "user" ? "flex-start" : "flex-end",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  background:
                    message.role === "user" ? "#2563eb" : "#334155",
                  padding: 14,
                  borderRadius: 12,
                  maxWidth: "85%",
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.8,
                }}
              >
                <small>
                  {message.role === "user" ? "أنت" : "المساعد"}
                </small>
                <div>{message.text}</div>
              </div>
            </div>
          ))}

          {loading && <p>المساعد يكتب الآن...</p>}
        </section>

        {pendingAction && (
          <section
            style={{
              background: "#1e293b",
              border: "1px solid #64748b",
              borderRadius: 14,
              padding: 18,
              marginTop: 14,
            }}
          >
            <h3>تأكيد إضافة مهمة</h3>
            <p>المهمة: {pendingAction.title}</p>
            <p>الوصف: {pendingAction.description || "بدون وصف"}</p>
            <p>المشروع: {pendingAction.projectName}</p>
            <p>الأولوية: {pendingAction.priority}</p>
            <p>تاريخ التسليم: {formatDate(pendingAction.dueDate)}</p>
            <p>المسؤول: {pendingAction.memberName}</p>
            <p>الحالة: قادم</p>

            <p style={{ color: "#94a3b8" }}>
              لن يتم حفظ المهمة إلا بعد ضغط زر التأكيد.
            </p>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={confirmAddTask}>
                تأكيد إضافة المهمة
              </button>
              <button onClick={cancelPendingAction}>
                إلغاء
              </button>
            </div>
          </section>
        )}

        {pendingEditAction && (
          <section
            style={{
              background: "#1e293b",
              border: "1px solid #64748b",
              borderRadius: 14,
              padding: 18,
              marginTop: 14,
            }}
          >
            <h3>
              {pendingEditAction.kind === "delete"
                ? "تأكيد حذف المهمة"
                : "مراجعة التعديل قبل التنفيذ"}
            </h3>

            <p>المهمة: {pendingEditAction.taskTitle}</p>
            <p>المشروع: {pendingEditAction.projectName}</p>
            <p>{getPendingEditDescription()}</p>

            <p style={{ color: "#94a3b8" }}>
              لن يتم تنفيذ العملية إلا بعد موافقتك.
            </p>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={confirmTaskEdit}>
                {pendingEditAction.kind === "delete"
                  ? "تأكيد الحذف"
                  : "تأكيد التعديل"}
              </button>

              <button onClick={cancelTaskEdit}>
                إلغاء
              </button>
            </div>
          </section>
        )}

        <div
          style={{
            display: "flex",
            gap: 10,
            marginTop: 14,
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") sendMessage();
            }}
            placeholder={
              waitingForConfirmation
                ? "أكّد العملية أو ألغِها أولًا..."
                : "اكتب أمرك أو سؤالك هنا..."
            }
            disabled={loading || waitingForConfirmation}
            style={{
              flex: 1,
              minWidth: 0,
              padding: 14,
              borderRadius: 10,
              background: "#1e293b",
              color: "white",
              border: "1px solid #475569",
            }}
          />

          <button
            onClick={sendMessage}
            disabled={
              loading || waitingForConfirmation || !input.trim()
            }
          >
            إرسال
          </button>
        </div>
      </div>
    </main>
  );
}