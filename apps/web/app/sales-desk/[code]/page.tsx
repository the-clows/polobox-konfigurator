import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SalesDeskSeite } from "@/components/sales-desk-seite";
import { istSalesDeskCode } from "@/lib/zugang";

export const metadata: Metadata = { title: "POLO-BOX Sales-Desk – Download" };
export const dynamic = "force-dynamic";

/** Download-Seite der internen PC-Anwendung – nur über den geheimen Link erreichbar */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!istSalesDeskCode(code)) notFound();
  return <SalesDeskSeite setup={`/sales-desk/${code}/setup`} />;
}
