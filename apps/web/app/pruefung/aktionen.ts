"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PRUEFER_COOKIE, neueSitzung, pruefKennwortPasst, pruefzugangEingerichtet, pruefzugangOffen } from "@/lib/zugang";

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Anmeldung zum Prüfzugang. Fehlversuche werden verzögert beantwortet. */
export async function anmelden(form: FormData): Promise<void> {
  if (!pruefzugangOffen()) redirect("/pruefung");
  if (!pruefzugangEingerichtet()) redirect("/pruefung?fehler=einrichtung");
  const sitzung = pruefKennwortPasst(form.get("kennwort")) ? neueSitzung() : null;
  if (!sitzung) {
    await pause(1000);
    redirect("/pruefung?fehler=1");
  }
  (await cookies()).set(PRUEFER_COOKIE, sitzung.wert, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/pruefung", expires: sitzung.bis,
  });
  redirect("/pruefung");
}

export async function abmelden(): Promise<void> {
  (await cookies()).delete({ name: PRUEFER_COOKIE, path: "/pruefung" });
  redirect("/pruefung");
}
