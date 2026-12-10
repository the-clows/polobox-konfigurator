import { NextResponse } from "next/server";
import { zumInstaller } from "@/lib/installer-weiterleitung";
import { hatPruefSitzung } from "@/lib/pruef-sitzung";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await hatPruefSitzung())) return new NextResponse("Nicht angemeldet", { status: 401 });
  return zumInstaller();
}
