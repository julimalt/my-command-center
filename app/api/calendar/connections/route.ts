import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/serverAuth";
import { db } from "@/lib/firebaseAdmin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const [personal, work] = await Promise.all([
      db.doc(`users/${user.uid}/calendarConnections/personal`).get(),
      db.doc(`users/${user.uid}/calendarConnections/work`).get()
    ]);
    const shape = (snap: FirebaseFirestore.DocumentSnapshot) => ({
      connected: snap.exists,
      email: snap.exists ? snap.data()?.email : undefined
    });
    return NextResponse.json({ connections: { personal: shape(personal), work: shape(work) } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read connections" }, { status: 401 });
  }
}
