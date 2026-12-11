
"use client";

import { useEffect, useState } from "react";
import { addActivity } from "../../lib/activity";

type Message = {
  role: "user" | "assistant";
  text: string;
};

type Memory = {
  userName: string;
  facts: string[];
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

const CHAT_KEY = "mohamed-os-assistant-chat";
const MEMORY_KEY = "mohamed-os-permanent-memory";

const welcome: Message = {
  role: "assistant",
  text: "أهلًا بك! أنا مساعد Mohamed OS. أقدر أساعدك في مشاريعك ومهامك ودراستك وعملك.",
};

const TASK_FIELD_PATTERN =
  /(وصف المهمة|وصفها|الوصف|الأولوية|الاولوية|موعد التسليم|تاريخ التسليم|التسليم|العضو المسؤول|المسؤول عنها|المسؤول|العضو)\s*[:：]?\s*/gu;

function readLocalData(key: string): any[] {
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

  if (
    ["عاجلة", "عاجل", "حرجة", "مرتفع جدا"].includes(normalized)
  ) {
    return "عاجلة";
  }

  if (
    ["عالية", "عالي", "مرتفع", "high"].includes(normalized)
  ) {
    return "عالية";
  }

  if (
    ["متوسطة", "متوسط", "عادي", "medium"].includes(normalized)
  ) {
    return "متوسطة";
  }

  if (
    ["منخفضة", "منخفض", "قليلة", "low"].includes(normalized)
  ) {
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

function getStatusLabel(status: string): string {
  if (status === "مكتمل") return "مكتملة";
  if (status === "قيد التنفيذ") return "قيد التنفيذ";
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
        setMemory({
          userName: parsed.userName || "",
          facts: Array.isArray(parsed.facts) ? parsed.facts : [],
        });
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

  function saveMemory(next: Memory) {
    setMemory(next);
    localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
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
    const tasks: Task[] = readLocalData("mohamed-os-tasks");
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
    const projects: Project[] = readLocalData("mohamed-os-projects");

    const project = projects.find(
      (item) => Number(item.id) === Number(projectId)
    );

    return project?.name || "بدون مشروع";
  }

  // إضافة مهمة جديدة بعد موافقة المستخدم
  function confirmAddTask() {
    if (!pendingAction) return;

    const projects: Project[] = readLocalData("mohamed-os-projects");
    const tasks: Task[] = readLocalData("mohamed-os-tasks");
    const team: TeamMember[] = readLocalData("mohamed-os-team");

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

    localStorage.setItem(
      "mohamed-os-tasks",
      JSON.stringify(updatedTasks)
    );

    addActivity(
      "إضافة مهمة",
      `تمت إضافة المهمة: ${newTask.title} إلى مشروع ${pendingAction.projectName} | الأولوية: ${newTask.priority} | المسؤول: ${pendingAction.memberName}`,
      "task",
      newTask.id
    );

    addAssistantMessage(
      `تمت إضافة المهمة بنجاح:\n${newTask.title}\nالمشروع: ${pendingAction.projectName}\nالوصف: ${newTask.description || "بدون وصف"}\nالأولوية: ${newTask.priority}\nتاريخ التسليم: ${newTask.dueDate || "غير محدد"}\nالمسؤول: ${pendingAction.memberName}\nالحالة: قادم`
    );

    setPendingAction(null);
  }

  function cancelPendingAction() {
    setPendingAction(null);
    addAssistantMessage("تم إلغاء إضافة المهمة. لم يتم تغيير أي بيانات.");
  }

  // تنفيذ التعديل أو الحذف بعد موافقة المستخدم
  function confirmTaskEdit() {
    if (!pendingEditAction) return;

    const tasks: Task[] = readLocalData("mohamed-os-tasks");
    const team: TeamMember[] = readLocalData("mohamed-os-team");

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

    localStorage.setItem(
      "mohamed-os-tasks",
      JSON.stringify(updatedTasks)
    );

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

    addActivity(
      actionLabels[pendingEditAction.kind],
      `${details} | المشروع: ${pendingEditAction.projectName}`,
      "task",
      pendingEditAction.taskId
    );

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

  function showTaskList(mode: "overdue" | "upcoming") {
    const tasks: Task[] = readLocalData("mohamed-os-tasks");
    const today = getLocalDateString();

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 7);
    const nextWeek = getLocalDateString(endDate);

    const filtered = tasks.filter((task) => {
      if (!task.dueDate || task.status === "مكتمل") return false;

      if (mode === "overdue") {
        return task.dueDate < today;
      }

      return task.dueDate >= today && task.dueDate <= nextWeek;
    });

    if (filtered.length === 0) {
      addAssistantMessage(
        mode === "overdue"
          ? "ممتاز! لا توجد مهام متأخرة مسجلة حاليًا."
          : "لا توجد مهام مستحقة خلال الأيام السبعة القادمة."
      );
      return;
    }

    const projects: Project[] = readLocalData("mohamed-os-projects");
    const team: TeamMember[] = readLocalData("mohamed-os-team");

    const lines = filtered
      .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
      .map((task, index) => {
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

    addAssistantMessage(
      `${mode === "overdue" ? "المهام المتأخرة" : "المهام المستحقة خلال 7 أيام"} (${filtered.length}):\n\n${lines.join("\n\n")}`
    );
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", text },
    ];

    let nextMemory = {
      ...memory,
      facts: [...memory.facts],
    };

    const nameMatch = text.match(
      /(?:أنا اسمي|انا اسمي|اسمي)\s+([\p{L}]+)/u
    );

    if (nameMatch) {
      nextMemory.userName = nameMatch[1];
    }

    const factMatch = text.match(
      /^(?:افتكر|احفظ|سجل في ذاكرتك)\s*(?:أن|إن)?\s*(.+)$/u
    );

    if (factMatch) {
      const fact = factMatch[1].trim();

      if (fact && !nextMemory.facts.includes(fact)) {
        nextMemory.facts.push(fact);
      }
    }

    if (nameMatch || factMatch) {
      saveMemory(nextMemory);
    }

    setMessages(updatedMessages);
    setInput("");

    // عرض المهام المتأخرة
    if (
      /(?:اعرض|اظهر|وريني|هات|قائمة)\s+(?:لي\s+)?(?:كل\s+)?المهام\s+(?:المتأخرة|المتاخرة)/u.test(
        normalizeArabicText(text)
      ) ||
      normalizeArabicText(text).includes("المهام المتاخره")
    ) {
      showTaskList("overdue");
      return;
    }

    // عرض المهام القريبة خلال 7 أيام
    if (
      /(?:اعرض|اظهر|وريني|هات|قائمة)\s+(?:لي\s+)?(?:كل\s+)?المهام\s+(?:القادمة|القادمه|القريبة|القريبه)/u.test(
        normalizeArabicText(text)
      ) ||
      normalizeArabicText(text).includes("المهام القادمة")
    ) {
      showTaskList("upcoming");
      return;
    }

    // حذف مهمة بعد موافقة المستخدم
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

    // تعديل وصف المهمة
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

    // تعديل أولوية المهمة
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

    // تعديل موعد التسليم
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

    // تغيير حالة مهمة
    const statusMatch = text.match(
      /(?:غيّر|غير|عدّل|عدل)\s+حالة\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s+(?:إلى|الى)\s+(قادم|قيد التنفيذ|مكتمل)/u
    );

    if (statusMatch) {
      const task = findUniqueTask(statusMatch[1].trim());
      if (!task) return;

      setPendingEditAction({
        kind: "status",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        newStatus: statusMatch[2].trim(),
      });
      return;
    }

    // إسناد مهمة إلى عضو فريق
    const assignMatch = text.match(
      /^\s*(?:اسند|أسند|عيّن|عين|كلّف|كلف)\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s+(?:إلى|الى)\s+(.+?)\s*[.!؟?]?\s*$/u
    );

    if (assignMatch) {
      const task = findUniqueTask(assignMatch[1].trim());
      if (!task) return;

      const memberName = assignMatch[2].trim();
      const team: TeamMember[] = readLocalData("mohamed-os-team");
      const normalizedMemberName = normalizeArabicText(memberName);

      const matchingMembers = team.filter(
        (member) =>
          normalizeArabicText(member.name || "") === normalizedMemberName ||
          normalizeArabicText(member.role || "") === normalizedMemberName
      );

      if (matchingMembers.length === 0) {
        const availableMembers = team
          .map((member) => member.name || member.role)
          .filter(Boolean);

        addAssistantMessage(
          `لم أجد عضوًا باسم "${memberName}". أعضاء الفريق المسجلون: ${
            availableMembers.length
              ? availableMembers.join("، ")
              : "لا يوجد أعضاء مسجلون"
          }`
        );
        return;
      }

      if (matchingMembers.length > 1) {
        addAssistantMessage(
          `وجدت أكثر من عضو مطابق لـ "${memberName}". استخدم الاسم الكامل للعضو.`
        );
        return;
      }

      const member = matchingMembers[0];

      setPendingEditAction({
        kind: "assign",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: getProjectName(task.projectId),
        memberId: Number(member.id),
        memberName: member.name,
      });
      return;
    }

    // إضافة مهمة جديدة بكل تفاصيلها
    const addTaskMatch = text.match(
      /(?:أضف|ضيف|أنشئ|اعمل)\s+مهمة\s+(.+?)\s+(?:لمشروع|في مشروع)\s+(.+)/u
    );

    if (addTaskMatch) {
      const taskTitle = addTaskMatch[1].trim();
      const extracted = extractTaskFields(addTaskMatch[2]);
      const projectName = extracted.projectName;
      const fields = extracted.fields;

      const projects: Project[] = readLocalData("mohamed-os-projects");
      const team: TeamMember[] = readLocalData("mohamed-os-team");

      const project = projects.find(
        (item) =>
          normalizeArabicText(item.name) ===
          normalizeArabicText(projectName)
      );

      if (!project) {
        addAssistantMessage(
          `لم أجد مشروعًا باسم "${projectName}". تأكد من كتابة اسم المشروع كما هو مسجل.`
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
        const normalizedMember = normalizeArabicText(fields.memberName);

        const matchingMembers = team.filter(
          (member) =>
            normalizeArabicText(member.name || "") === normalizedMember ||
            normalizeArabicText(member.role || "") === normalizedMember
        );

        if (matchingMembers.length === 0) {
          const availableMembers = team
            .map((member) => `${member.name} (${member.role})`)
            .filter(Boolean);

          addAssistantMessage(
            `لم أجد عضوًا باسم "${fields.memberName}".\nالأعضاء المسجلون حاليًا: ${
              availableMembers.length
                ? availableMembers.join("، ")
                : "لا يوجد أعضاء مسجلون"
            }\nاستخدم اسم عضو مسجل أو مسمى وظيفيًا مطابقًا.`
          );
          return;
        }

        if (matchingMembers.length > 1) {
          addAssistantMessage(
            `وجدت أكثر من عضو مطابق لـ "${fields.memberName}". استخدم الاسم الكامل للعضو لتحديد المسؤول.`
          );
          return;
        }

        assignedTo = Number(matchingMembers[0].id);
        memberName = matchingMembers[0].name;
      }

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

    // الأسئلة العادية إلى Gemini
    setLoading(true);

    try {
      const projects = readLocalData("mohamed-os-projects");
      const tasks = readLocalData("mohamed-os-tasks");
      const team = readLocalData("mohamed-os-team");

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

      addAssistantMessage(data.reply);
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
  }

  function getPendingEditDescription(): string {
    if (!pendingEditAction) return "";

    switch (pendingEditAction.kind) {
      case "delete":
        return "سيتم حذف المهمة نهائيًا.";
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

        {/* الذاكرة الدائمة */}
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

          {memory.facts.map((fact, index) => (
            <div
              key={`${index}-${fact}`}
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
              <span>{fact}</span>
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

        {/* المحادثة */}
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

        {/* تأكيد إضافة مهمة */}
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

        {/* تأكيد تعديل أو حذف مهمة */}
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

        {/* إدخال الرسائل */}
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
            placeholder="اكتب أمرك أو سؤالك هنا..."
            disabled={loading}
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
            disabled={loading || !input.trim()}
          >
            إرسال
          </button>
        </div>
      </div>
    </main>
  );
}
