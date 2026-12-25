import { auth } from "@/lib/firebase/auth";
import type { TimelineSettings } from "@/lib/timeline";

const endpoint = "/api/admin/journey-timeline";

export async function readTimeline(admin = false): Promise<{settings: TimelineSettings; revision: number}> {
  const token = admin ? await auth.currentUser?.getIdToken() : undefined;
  if (admin && !token) throw new Error("Admin sign-in required.");
  const response = await fetch(endpoint, {
    cache: "no-store",
    headers: token ? { Authorization: "Bearer " + token } : {},
  });
  if (!response.ok) throw new Error("Could not load timeline settings.");
  return response.json();
}

export async function saveTimeline(settings: TimelineSettings, revision: number) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Admin sign-in required.");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({settings, revision}),
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Could not save timeline settings.");
  }
}
