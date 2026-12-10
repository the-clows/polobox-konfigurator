import { NextResponse } from "next/server";
import { zumInstaller } from "@/lib/installer-weiterleitung";
import { istSalesDeskCode } from "@/lib/zugang";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!istSalesDeskCode(code)) return new NextResponse("Nicht gefunden", { status: 404 });
  return zumInstaller();
}
