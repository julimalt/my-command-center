import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "@/lib/firebaseAdmin";
import { requireUser } from "@/lib/serverAuth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const body = await request.json();
    const debtId = typeof body.debtId === "string" ? body.debtId : "";
    const amount = Number(body.amount);
    const sourceAccount = typeof body.sourceAccount === "string" ? body.sourceAccount.trim().slice(0, 100) : "Salary";
    if (!debtId || debtId.length > 150 || debtId.includes("/") || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Invalid debt payment details." }, { status: 400 });
    }

    const userRef = db.collection("users").doc(user.uid);
    const debtRef = userRef.collection("finances").doc(debtId);
    const expenseRef = userRef.collection("finances").doc();
    const result = await db.runTransaction(async (transaction) => {
      const debtSnapshot = await transaction.get(debtRef);
      if (!debtSnapshot.exists) throw new Error("Debt not found.");
      const debt = debtSnapshot.data() || {};
      if (debt.kind !== "Debt") throw new Error("This item is not a debt.");
      const remaining = Math.max(0, Number(debt.remainingBalance ?? debt.amount ?? 0));
      if (amount > remaining) throw new Error("Payment exceeds the remaining balance.");
      const nextRemaining = Math.max(0, remaining - amount);
      const payments = Array.isArray(debt.payments) ? debt.payments : [];
      const payment = { amount, date: new Date().toISOString().slice(0, 10), sourceAccount: sourceAccount || "Salary" };
      transaction.update(debtRef, {
        paidAmount: Number(debt.paidAmount || 0) + amount,
        remainingBalance: nextRemaining,
        payments: [...payments, payment],
        status: nextRemaining === 0 ? "Paid" : "Partially paid",
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.set(expenseRef, {
        description: `Debt payment — ${String(debt.description || "Debt")}`,
        kind: "Expense",
        amount,
        currency: debt.currency || "ARS",
        date: payment.date,
        category: "Debt payment",
        sourceAccount: payment.sourceAccount,
        debtId,
        debtPayment: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { remainingBalance: nextRemaining, expenseId: expenseRef.id, currency: debt.currency || "ARS" };
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not register debt payment.";
    return NextResponse.json({ error: message }, { status: message.includes("token") ? 401 : 400 });
  }
}
