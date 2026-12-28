import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { makeOAuthClient } from "@/lib/google";
import { verifyState } from "@/lib/oauthState";
import { encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const appUrl = process.env.APP_URL || request.nextUrl.origin;
  try {
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const oauthError = request.nextUrl.searchParams.get("error");
    if (oauthError) return NextResponse.redirect(`${appUrl}/?calendar_error=${encodeURIComponent(oauthError)}`);
    if (!code || !state) throw new Error("Missing OAuth code or state");

    const payload = verifyState(state);
    const oauth = makeOAuthClient();
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) throw new Error("Google did not return a refresh token. Revoke this app in Google Account permissions and connect again.");
    oauth.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: oauth });
    const { data: profile } = await oauth2.userinfo.get();

    await db.doc(`users/${payload.uid}/calendarConnections/${payload.slot}`).set({
      slot: payload.slot,
      email: profile.email || null,
      refreshTokenEncrypted: encryptSecret(tokens.refresh_token),
      connectedAt: new Date().toISOString(),
      scopes: tokens.scope || ""
    }, { merge: true });

    return NextResponse.redirect(`${appUrl}/?calendar=connected&slot=${payload.slot}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Calendar connection failed";
    return NextResponse.redirect(`${appUrl}/?calendar_error=${encodeURIComponent(message)}`);
  }
}
