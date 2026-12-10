import type { Metadata } from "next";
import Link from "next/link";
import { SalesDeskSeite } from "@/components/sales-desk-seite";
import { verlangePruefSitzung } from "@/lib/pruef-sitzung";

export const metadata: Metadata = { title: "POLO-BOX Sales-Desk – Download (Prüfzugang)" };
export const dynamic = "force-dynamic";

export default async function Page() {
  await verlangePruefSitzung();
  return <SalesDeskSeite setup="/pruefung/sales-desk/setup" kopfZusatz={<Link href="/pruefung">Prüfzugang</Link>} />;
}
