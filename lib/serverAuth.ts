import { NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebaseAdmin";

export async function requireUser(request: NextRequest) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new Error("Missing Firebase ID token");
  return adminAuth.verifyIdToken(token);
}
