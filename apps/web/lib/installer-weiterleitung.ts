import "server-only";
import { NextResponse } from "next/server";
import { downloadAdresse, neuesterInstaller } from "@/lib/sales-desk-download";

/** Leitet auf den neuesten geprüften Installer (ZIP) weiter; die signierte GitHub-Adresse gilt ca. 1 Minute */
export async function zumInstaller(): Promise<NextResponse> {
  const installer = await neuesterInstaller();
  const ziel = installer ? await downloadAdresse(installer.id) : null;
  if (!ziel) return new NextResponse("Der Installer ist derzeit nicht verfügbar. Bitte später erneut versuchen.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return NextResponse.redirect(ziel, { status: 302, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
