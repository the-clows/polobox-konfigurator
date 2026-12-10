import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PRUEFER_COOKIE, sitzungGueltig } from "@/lib/zugang";

export async function hatPruefSitzung(): Promise<boolean> {
  return sitzungGueltig((await cookies()).get(PRUEFER_COOKIE)?.value);
}

/** Geschützte Seiten des Prüfzugangs: ohne gültige Sitzung zurück zur Anmeldung */
export async function verlangePruefSitzung(): Promise<void> {
  if (!(await hatPruefSitzung())) redirect("/pruefung");
}
