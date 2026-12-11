
export type Activity = {
  id: number;
  action: string;
  description: string;
  entityType: "task" | "project" | "team" | "system";
  entityId?: number;
  createdAt: string;
};

const ACTIVITY_KEY = "mohamed-os-activity";

export const ACTIVITY_UPDATED_EVENT = "mohamed-os-activity-updated";

export function readActivities(): Activity[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(ACTIVITY_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function notifyActivityUpdated() {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new Event(ACTIVITY_UPDATED_EVENT));
}

export function addActivity(
  action: string,
  description: string,
  entityType: Activity["entityType"],
  entityId?: number
): void {
  if (typeof window === "undefined") return;

  const activities = readActivities();

  const newActivity: Activity = {
    id: Date.now(),
    action,
    description,
    entityType,
    entityId,
    createdAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(
      ACTIVITY_KEY,
      JSON.stringify([newActivity, ...activities].slice(0, 500))
    );

    notifyActivityUpdated();
  } catch (error) {
    console.error("تعذر حفظ النشاط:", error);
  }
}

export function clearActivities(): void {
  if (typeof window === "undefined") return;

  localStorage.removeItem(ACTIVITY_KEY);
  notifyActivityUpdated();
}
