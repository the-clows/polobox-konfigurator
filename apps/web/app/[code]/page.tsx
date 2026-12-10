import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KonfiguratorSeite } from "@/components/konfigurator-seite";
import { istSoloCode } from "@/lib/zugang";

/** Manifest je Zugangslink, damit die installierte Webapp direkt im Konfigurator startet */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  return istSoloCode(code) ? { manifest: `/${code}/manifest.webmanifest` } : {};
}

/** Konfigurator für Kolleginnen und Kollegen: erreichbar nur über den geheimen Link */
export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ rohrsystem?: string }> }) {
  const { code } = await params;
  if (!istSoloCode(code)) notFound();
  return <KonfiguratorSeite rohrsystemWunsch={(await searchParams).rohrsystem} />;
}
