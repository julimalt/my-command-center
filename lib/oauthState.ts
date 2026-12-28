import crypto from "node:crypto";

type StatePayload = { uid: string; slot: "personal" | "work"; nonce: string; exp: number };

function secret() {
  const value = process.env.OAUTH_STATE_SECRET;
  if (!value) throw new Error("Missing OAUTH_STATE_SECRET");
  return value;
}

export function signState(payload: StatePayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyState(state: string): StatePayload {
  const [body, signature] = state.split(".");
  if (!body || !signature) throw new Error("Invalid OAuth state");
  const expected = crypto.createHmac("sha256", secret()).update(body).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    throw new Error("OAuth state signature mismatch");
  }
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as StatePayload;
  if (!payload.uid || !["personal", "work"].includes(payload.slot) || payload.exp < Date.now()) {
    throw new Error("Expired or invalid OAuth state");
  }
  return payload;
}
