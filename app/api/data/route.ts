import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "@/lib/firebaseAdmin";
import { requireUser } from "@/lib/serverAuth";

export const runtime = "nodejs";
const ALLOWED = new Set(["goals", "tasks", "projects", "habits", "finances", "weeklyReviews", "inbox", "contentStudio", "career", "personal", "salesforceVault", "meetingNotes", "followUps", "languages", "attachments", "settings"]);
const MAX_TEXT = 5000;

function clean(value: unknown): unknown {
  if (typeof value === "string") return value.trim().slice(0, MAX_TEXT);
  if (Array.isArray(value)) return value.slice(0, 100).map(clean);
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>).slice(0, 60)) {
      if (["__proto__", "prototype", "constructor", "id", "uid", "ownerId", "createdAt", "updatedAt"].includes(key)) continue;
      result[key] = clean(item);
    }
    return result;
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "boolean" || value === null) return value;
  return undefined;
}

function collectionName(value: string | null) {
  if (!value || !ALLOWED.has(value)) throw new Error("Invalid data section.");
  return value;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const collection = collectionName(request.nextUrl.searchParams.get("collection"));
    const snapshot = await db.collection("users").doc(user.uid).collection(collection).orderBy("updatedAt", "desc").limit(500).get();
    const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ items });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load data.";
    return NextResponse.json({ error: message }, { status: message.includes("token") ? 401 : 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const collection = collectionName(body.collection);
    const data = clean(body.data) as Record<string, unknown>;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid item data.");
    const ref = db.collection("users").doc(user.uid).collection(collection).doc();
    await ref.set({ ...data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    return NextResponse.json({ item: { id: ref.id, ...data } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save item.";
    return NextResponse.json({ error: message }, { status: message.includes("token") ? 401 : 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const collection = collectionName(body.collection);
    const id = typeof body.id === "string" ? body.id : "";
    if (!id || id.length > 150 || id.includes("/")) throw new Error("Invalid item ID.");
    const data = clean(body.data) as Record<string, unknown>;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid item data.");
    const ref = db.collection("users").doc(user.uid).collection(collection).doc(id);
    await ref.set({ ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update item.";
    return NextResponse.json({ error: message }, { status: message.includes("token") ? 401 : 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const collection = collectionName(body.collection);
    const id = typeof body.id === "string" ? body.id : "";
    if (!id || id.length > 150 || id.includes("/")) throw new Error("Invalid item ID.");
    await db.collection("users").doc(user.uid).collection(collection).doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete item.";
    return NextResponse.json({ error: message }, { status: message.includes("token") ? 401 : 400 });
  }
}
