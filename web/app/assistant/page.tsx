"use client";

import { useEffect, useState } from "react";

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
  projectId: number;
  projectName: string;
};

type PendingTaskEdit = {
  kind: "status" | "assign" | "delete";
  taskId: number;
  taskTitle: string;
  projectName: string;
  newStatus?: string;
  memberId?: number;
  memberName?: string;
};

const CHAT_KEY = "mohamed-os-assistant-chat";
const MEMORY_KEY = "mohamed-os-permanent-memory";

const welcome: Message = {
  role: "assistant",
  text: "أهلًا بك! أنا مساعد Mohamed OS. أقدر أساعدك في مشاريعك ومهامك ودراستك وعملك.",
};

function readLocalData(key: string): any[] {
  try {
    const value = localStorage.getItem(key);
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// توحيد الكتابة العربية لتسهيل مطابقة الأسماء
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

  // إضافة مهمة جديدة بعد موافقة المستخدم
  function confirmAddTask() {
    if (!pendingAction) return;

    const projects = readLocalData("mohamed-os-projects");
    const tasks: Task[] = readLocalData("mohamed-os-tasks");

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

    const newTask: Task = {
      id: Date.now(),
      title: pendingAction.title,
      category: "مهمة مشروع",
      status: "قادم",
      projectId: pendingAction.projectId,
      assignedTo: null,
    };

    const updatedTasks = [...tasks, newTask];

    localStorage.setItem(
      "mohamed-os-tasks",
      JSON.stringify(updatedTasks)
    );

    addAssistantMessage(
      `تمت إضافة المهمة بنجاح:\n${newTask.title}\nالمشروع: ${pendingAction.projectName}\nالحالة: قادم`
    );

    setPendingAction(null);
  }

  function cancelPendingAction() {
    setPendingAction(null);
    addAssistantMessage("تم إلغاء إضافة المهمة. لم يتم تغيير أي بيانات.");
  }

  // تنفيذ تعديل أو حذف المهمة بعد موافقة المستخدم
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

    if (pendingEditAction.kind === "delete") {
      updatedTasks.splice(taskIndex, 1);
    } else if (pendingEditAction.kind === "status") {
      updatedTasks[taskIndex] = {
        ...updatedTasks[taskIndex],
        status: pendingEditAction.newStatus!,
      };
    } else {
      const memberExists = team.some(
        (member) =>
          Number(member.id) === pendingEditAction.memberId
      );

      if (!memberExists) {
        addAssistantMessage(
          "عضو الفريق لم يعد موجودًا. لم يتم تنفيذ الإسناد."
        );
        setPendingEditAction(null);
        return;
      }

      updatedTasks[taskIndex] = {
        ...updatedTasks[taskIndex],
        assignedTo: pendingEditAction.memberId!,
      };
    }

    localStorage.setItem(
      "mohamed-os-tasks",
      JSON.stringify(updatedTasks)
    );

    const result =
      pendingEditAction.kind === "delete"
        ? "تم حذف المهمة بنجاح."
        : pendingEditAction.kind === "status"
          ? `تم تغيير حالة المهمة إلى: ${pendingEditAction.newStatus}`
          : `تم إسناد المهمة إلى: ${pendingEditAction.memberName}`;

    addAssistantMessage(
      `${result}\nالمهمة: ${pendingEditAction.taskTitle}`
    );

    setPendingEditAction(null);
  }

  function cancelTaskEdit() {
    setPendingEditAction(null);
    addAssistantMessage(
      "تم إلغاء العملية. لم يتم تغيير أي بيانات."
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

    // حفظ الاسم في الذاكرة
    const nameMatch = text.match(
      /(?:أنا اسمي|انا اسمي|اسمي)\s+([\p{L}]+)/u
    );

    if (nameMatch) {
      nextMemory.userName = nameMatch[1];
    }

    // حفظ معلومة جديدة في الذاكرة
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

    // =========================================
    // 0. حذف مهمة بعد موافقة المستخدم
    // =========================================

    const deleteMatch = text.match(
      /^\s*(?:احذف|امسح|الغ|ألغِ)\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s*[.!؟?]?\s*$/u
    );

    if (deleteMatch) {
      const taskTitle = deleteMatch[1].trim();
      const tasks: Task[] = readLocalData("mohamed-os-tasks");
      const projects: Project[] = readLocalData(
        "mohamed-os-projects"
      );
      const normalizedTaskTitle = normalizeArabicText(taskTitle);

      const matchingTasks = tasks.filter(
        (task) =>
          normalizeArabicText(task.title) === normalizedTaskTitle
      );

      if (matchingTasks.length === 0) {
        addAssistantMessage(`لم أجد مهمة باسم "${taskTitle}".`);
        return;
      }

      if (matchingTasks.length > 1) {
        addAssistantMessage(
          "وجدت أكثر من مهمة بنفس الاسم. لا أريد حذف المهمة الخطأ. حدّد المشروع أو استخدم اسمًا أوضح."
        );
        return;
      }

      const task = matchingTasks[0];
      const project = projects.find(
        (item) => Number(item.id) === Number(task.projectId)
      );

      setPendingEditAction({
        kind: "delete",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: project?.name || "بدون مشروع",
      });

      return;
    }

    // =========================================
    // 1. تغيير حالة مهمة
    // =========================================

    const statusMatch = text.match(
      /(?:غيّر|غير|عدّل|عدل)\s+حالة\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s+(?:إلى|الى)\s+(قادم|قيد التنفيذ|مكتمل)/u
    );

    if (statusMatch) {
      const taskTitle = statusMatch[1].trim();
      const newStatus = statusMatch[2].trim();

      const tasks: Task[] = readLocalData("mohamed-os-tasks");
      const projects: Project[] = readLocalData(
        "mohamed-os-projects"
      );

      const normalizedTaskTitle = normalizeArabicText(taskTitle);

      const matchingTasks = tasks.filter(
        (task) =>
          normalizeArabicText(task.title) === normalizedTaskTitle
      );

      if (matchingTasks.length === 0) {
        addAssistantMessage(
          `لم أجد مهمة باسم "${taskTitle}".`
        );
        return;
      }

      if (matchingTasks.length > 1) {
        addAssistantMessage(
          "وجدت أكثر من مهمة بنفس الاسم. استخدم اسم المشروع لتحديد المهمة المطلوبة."
        );
        return;
      }

      const task = matchingTasks[0];

      const project = projects.find(
        (item) => Number(item.id) === Number(task.projectId)
      );

      setPendingEditAction({
        kind: "status",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: project?.name || "بدون مشروع",
        newStatus,
      });

      return;
    }

    // =========================================
    // 2. إسناد مهمة إلى عضو فريق
    // يدعم: اسند المهمة: اسم المهمة إلى اسم العضو
    // =========================================

    const assignMatch = text.match(
      /^\s*(?:اسند|أسند|عيّن|عين|كلّف|كلف)\s+(?:المهمة|مهمة)\s*[:：-]?\s*(.+?)\s+(?:إلى|الى)\s+(.+?)\s*[.!؟?]?\s*$/u
    );

    if (assignMatch) {
      const taskTitle = assignMatch[1].trim();
      const memberName = assignMatch[2].trim();

      const tasks: Task[] = readLocalData("mohamed-os-tasks");
      const projects: Project[] = readLocalData(
        "mohamed-os-projects"
      );
      const team: TeamMember[] = readLocalData("mohamed-os-team");

      const normalizedTaskTitle = normalizeArabicText(taskTitle);

      const matchingTasks = tasks.filter(
        (task) =>
          normalizeArabicText(task.title) === normalizedTaskTitle
      );

      if (matchingTasks.length === 0) {
        const availableNames = tasks
          .map((task) => task.title)
          .filter(Boolean)
          .slice(0, 10);

        addAssistantMessage(
          `لم أجد مهمة باسم "${taskTitle}".\nتأكد من كتابة الاسم كما هو مسجل.\nبعض المهام الموجودة: ${
            availableNames.length
              ? availableNames.join("، ")
              : "لا توجد مهام مسجلة"
          }`
        );
        return;
      }

      if (matchingTasks.length > 1) {
        addAssistantMessage(
          "وجدت أكثر من مهمة بنفس الاسم. لا أريد إسناد المهمة الخطأ. حدّد المشروع أو استخدم اسمًا أوضح."
        );
        return;
      }

      const task = matchingTasks[0];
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

      const project = projects.find(
        (item) => Number(item.id) === Number(task.projectId)
      );

      setPendingEditAction({
        kind: "assign",
        taskId: Number(task.id),
        taskTitle: task.title,
        projectName: project?.name || "بدون مشروع",
        memberId: Number(member.id),
        memberName: member.name,
      });

      return;
    }

    // =========================================
    // 3. إضافة مهمة جديدة إلى مشروع
    // =========================================

    const addTaskMatch = text.match(
      /(?:أضف|ضيف|أنشئ|اعمل)\s+مهمة\s+(.+?)\s+(?:لمشروع|في مشروع)\s+(.+)/u
    );

    if (addTaskMatch) {
      const taskTitle = addTaskMatch[1].trim();
      const projectName = addTaskMatch[2].trim();

      const projects: Project[] = readLocalData(
        "mohamed-os-projects"
      );

      const project = projects.find(
        (item) =>
          item.name.trim().toLowerCase() ===
          projectName.toLowerCase()
      );

      if (!project) {
        addAssistantMessage(
          `لم أجد مشروعًا باسم "${projectName}" في النظام. تأكد من كتابة اسم المشروع كما هو مسجل.`
        );
        return;
      }

      if (!taskTitle) {
        addAssistantMessage("اكتب عنوان المهمة أولًا.");
        return;
      }

      setPendingAction({
        title: taskTitle,
        projectId: Number(project.id),
        projectName: project.name,
      });

      return;
    }

    // =========================================
    // 4. إرسال الأسئلة العادية إلى Gemini
    // =========================================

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
        throw new Error(
          data.error || "حدث خطأ في الاتصال."
        );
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
                  message.role === "user"
                    ? "flex-start"
                    : "flex-end",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  background:
                    message.role === "user"
                      ? "#2563eb"
                      : "#334155",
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

        {/* بطاقة تأكيد إضافة مهمة */}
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
            <p>المشروع: {pendingAction.projectName}</p>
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

        {/* بطاقة تأكيد تعديل أو حذف مهمة */}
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
                : "تأكيد تعديل المهمة"}
            </h3>

            <p>المهمة: {pendingEditAction.taskTitle}</p>
            <p>المشروع: {pendingEditAction.projectName}</p>

            {pendingEditAction.kind === "status" ? (
              <p>
                الحالة الجديدة: {pendingEditAction.newStatus}
              </p>
            ) : pendingEditAction.kind === "assign" ? (
              <p>
                العضو الجديد: {pendingEditAction.memberName}
              </p>
            ) : (
              <p style={{ color: "#f87171" }}>
                تحذير: سيتم حذف المهمة نهائيًا من قائمة المهام.
              </p>
            )}

            <p style={{ color: "#94a3b8" }}>
              {pendingEditAction.kind === "delete"
                ? "لن يتم الحذف إلا بعد ضغط زر التأكيد."
                : "لن يتم تنفيذ التعديل إلا بعد موافقتك."}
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