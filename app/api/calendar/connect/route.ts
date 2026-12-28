import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireUser } from "@/lib/serverAuth";
import { makeOAuthClient, CALENDAR_SCOPES } from "@/lib/google";
import { signState } from "@/lib/oauthState";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const slot = request.nextUrl.searchParams.get("slot");
    if (slot !== "personal" && slot !== "work") {
      return NextResponse.json({ error: "slot must be personal or work" }, { status: 400 });
    }
    const state = signState({ uid: user.uid, slot, nonce: crypto.randomUUID(), exp: Date.now() + 10 * 60 * 1000 });
    const oauth = makeOAuthClient();
    const url = oauth.generateAuthUrl({
      access_type: "offline",
      prompt: "consent select_account",
      include_granted_scopes: true,
      scope: CALENDAR_SCOPES,
      state
    });
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Authorization failed" }, { status: 401 });
  }
}
