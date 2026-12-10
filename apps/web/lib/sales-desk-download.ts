import "server-only";

/**
 * Download der PC-Anwendung (POLO-BOX Sales-Desk): neuester geprüfter Windows-Installer aus GitHub Actions (Branch main).
 * Das Repo ist privat – der Server fragt mit einem reinen Lese-Token (SALESDESK_GITHUB_TOKEN, Actions: read)
 * und leitet auf die kurzlebige, signierte Download-Adresse von GitHub weiter. Der Token verlässt nie den Server.
 */
const REPO = "the-clows/polobox-konfigurator";
const NAME = "POLO-BOX-Sales-Desk-Setup";

export type Installer = { id: number; erstellt: string; groesse: number };

function kopf(): HeadersInit | null {
  const token = process.env.SALESDESK_GITHUB_TOKEN;
  if (!token) return null;
  return { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "polobox-konfigurator" };
}

type Artefakt = { id: number; created_at: string; size_in_bytes: number; expired: boolean; workflow_run?: { head_branch?: string } };

export async function neuesterInstaller(): Promise<Installer | null> {
  const h = kopf();
  if (!h) return null;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/artifacts?name=${NAME}&per_page=50`, { headers: h, next: { revalidate: 300 } });
    if (!res.ok) { console.error("Sales-Desk-Download:", res.status); return null; }
    const { artifacts } = (await res.json()) as { artifacts: Artefakt[] };
    const a = artifacts
      .filter((x) => !x.expired && x.workflow_run?.head_branch === "main")
      .sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
    return a ? { id: a.id, erstellt: a.created_at, groesse: a.size_in_bytes } : null;
  } catch (e) {
    console.error("Sales-Desk-Download:", e);
    return null;
  }
}

/** Signierte Download-Adresse (gilt bei GitHub ca. 1 Minute) */
export async function downloadAdresse(id: number): Promise<string | null> {
  const h = kopf();
  if (!h) return null;
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/artifacts/${id}/zip`, { headers: h, redirect: "manual", cache: "no-store" });
  return res.status === 302 ? res.headers.get("location") : null;
}
