import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { requireUser } from "@/lib/serverAuth";
import { db } from "@/lib/firebaseAdmin";
import { decryptSecret } from "@/lib/crypto";
import { makeOAuthClient } from "@/lib/google";

export const runtime = "nodejs";

async function calendarFor(uid: string, slot: "personal" | "work") {
  const snap = await db.doc(`users/${uid}/calendarConnections/${slot}`).get();
  if (!snap.exists) throw new Error(`${slot} calendar is not connected`);
  const encrypted = snap.data()?.refreshTokenEncrypted;
  if (!encrypted) throw new Error(`Missing refresh token for ${slot}`);
  const oauth = makeOAuthClient();
  oauth.setCredentials({ refresh_token: decryptSecret(encrypted) });
  return google.calendar({ version: "v3", auth: oauth });
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const slots = ["personal", "work"] as const;
    const results = await Promise.all(slots.map(async slot => {
      try {
        const calendar = await calendarFor(user.uid, slot);
        const requestUrl = new URL(request.url);
        const startParam = requestUrl.searchParams.get("start");
        const endParam = requestUrl.searchParams.get("end");
        const timeMin = startParam ? new Date(startParam).toISOString() : new Date().toISOString();
        const timeMax = endParam ? new Date(endParam).toISOString() : undefined;
        const response = await calendar.events.list({
          calendarId: "primary",
          timeMin,
          ...(timeMax ? { timeMax } : {}),
          maxResults: 250,
          singleEvents: true,
          orderBy: "startTime"
        });
        return (response.data.items || []).map(event => ({
          id: `${slot}:${event.id}`,
          source: slot,
          summary: event.summary,
          start: event.start,
          end: event.end,
          htmlLink: event.htmlLink
        }));
      } catch {
        return [];
      }
    }));
    const events = results.flat().sort((a, b) =>
      String(a.start?.dateTime || a.start?.date || "").localeCompare(String(b.start?.dateTime || b.start?.date || ""))
    );
    return NextResponse.json({ events });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load calendar events" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const slot = body.slot;
    if (slot !== "personal" && slot !== "work") {
      return NextResponse.json({ error: "slot must be personal or work" }, { status: 400 });
    }
    if (!body.summary || !body.start || !body.end) {
      return NextResponse.json({ error: "summary, start and end are required" }, { status: 400 });
    }
    const calendar = await calendarFor(user.uid, slot);
    const response = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary: String(body.summary),
        start: { dateTime: new Date(body.start).toISOString() },
        end: { dateTime: new Date(body.end).toISOString() }
      }
    });
    return NextResponse.json({ event: response.data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create event" }, { status: 400 });
  }
}
