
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

type PendingAction = {
  title: string;
  projectId: number;
  projectName: string;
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

    // التعرف على أمر إضافة مهمة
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

    // إرسال الأسئلة العادية إلى Gemini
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
              <button onClick={() => deleteFact(index)}>حذف</button>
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
            <p>
              **المهمة:** {pendingAction.title}
            </p>
            <p>**المشروع:** {pendingAction.projectName}</p>
            <p>**الحالة:** قادم</p>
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

        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") sendMessage();
            }}
            placeholder="مثال: أضف مهمة تجهيز الملعب لمشروع Star Career"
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
