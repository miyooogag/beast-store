import { NextResponse } from "next/server";
import { createOwnerSession, getOwnerAuthRow, validPin, verifyPin } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const row = await getOwnerAuthRow();
  if (!row?.pin_hash) {
    return NextResponse.json({ error: "PIN owner belum dibuat." }, { status: 409 });
  }
  if (!validPin(body.pin) || !verifyPin(body.pin, row.pin_hash)) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return NextResponse.json({ error: "PIN salah. Coba lagi ya." }, { status: 401 });
  }
  await createOwnerSession();
  return NextResponse.json({ ok: true });
}
