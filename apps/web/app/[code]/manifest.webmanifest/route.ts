import { webappManifest } from "@/lib/manifest";
import { istSoloCode } from "@/lib/zugang";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!istSoloCode(code)) return new Response("Nicht gefunden", { status: 404 });
  return webappManifest(`/${code}`, "/");
}
