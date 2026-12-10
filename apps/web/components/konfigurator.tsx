"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import type { Box } from "@poloplast/domain/werkzeuge";
import { PoloBoxAnsichten, PoloBoxHostProvider, useStueckliste, type Ansicht, type PoloBoxHost, type PoloBoxNavigation } from "@poloplast/polobox-ui";

/**
 * POLO-BOX Konfigurator im Browser: bindet das gemeinsame Paket @poloplast/polobox-ui an Next.js an.
 * Rohrsystem und Ansicht stehen in der Adresse (?rohrsystem=VR&ansicht=liste); das Sortiment lädt die Seite
 * je Rohrsystem auf dem Server. Eigenständige Betriebsart: eine Stückliste im Browser, PDF ohne Preise,
 * keine Anmeldung, keine Nutzungszählung.
 */
export function Konfigurator({ rohrsystem, boxen }: { rohrsystem: string | null; boxen: Box[] }) {
  const router = useRouter();
  const pfad = usePathname();
  const liste = useStueckliste("polobox-solo");

  const adresse = (rohr: string | null, a: Ansicht) => {
    const p = new URLSearchParams(window.location.search);
    if (rohr) p.set("rohrsystem", rohr); else p.delete("rohrsystem");
    if (a === "liste") p.set("ansicht", "liste"); else p.delete("ansicht");
    const q = p.toString();
    return q ? `${pfad}?${q}` : pfad;
  };
  const navigation: PoloBoxNavigation = {
    rohrsystem: (k, a, anlass) => (anlass === "auswahl" ? router.replace(adresse(k, a), { scroll: false }) : router.replace(adresse(k, a))),
    ansicht: (a, rohr) => window.history.replaceState(null, "", adresse(rohr, a)),
    startAnsicht: () => (new URLSearchParams(window.location.search).get("ansicht") === "liste" ? "liste" : null),
  };
  const host = useMemo<PoloBoxHost>(() => ({ solo: true, liste }), [liste]);

  return (
    <PoloBoxHostProvider value={host}>
      <PoloBoxAnsichten rohrsystem={rohrsystem} boxen={boxen} navigation={navigation} />
    </PoloBoxHostProvider>
  );
}
