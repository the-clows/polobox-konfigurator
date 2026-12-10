import type { Metadata } from "next";
import Link from "next/link";
import { KonfiguratorSeite } from "@/components/konfigurator-seite";
import { verlangePruefSitzung } from "@/lib/pruef-sitzung";

export const metadata: Metadata = { title: "POLO-BOX Konfigurator – Prüfzugang", manifest: "/pruefung/manifest.webmanifest" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ rohrsystem?: string }> }) {
  await verlangePruefSitzung();
  return <KonfiguratorSeite rohrsystemWunsch={(await searchParams).rohrsystem} kopfZusatz={<Link href="/pruefung">Prüfzugang</Link>} />;
}
