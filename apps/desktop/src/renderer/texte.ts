/**
 * Textbausteine je Vorlage – in Register 5 änderbar. Seite 1 des Angebots ist das Anschreiben:
 * Betreff · Briefanrede (automatisch aus Register 1) · Anfangstext · Über uns · Gültigkeit · Schlusstext · Grußformel.
 * Textformat: Leerzeile = neuer Absatz, Zeile mit „- “ = Aufzählungspunkt, **fett**. Platzhalter in {{…}}.
 */

export type Vorlage = "Verarbeiter" | "Großhandel";
export type TextArt = "anpassbar" | "profil" | "fix";
export interface Textbaustein { id: string; name: string; art: TextArt; seite: "Anschreiben" | "Bedingungen"; einzeilig?: boolean }

export const TEXTBAUSTEINE: Textbaustein[] = [
  { id: "betreff", name: "Betreff", art: "anpassbar", seite: "Anschreiben", einzeilig: true },
  { id: "anfang", name: "Anfangstext", art: "anpassbar", seite: "Anschreiben" },
  { id: "unternehmen", name: "Über uns", art: "fix", seite: "Anschreiben" },
  { id: "gueltigkeit", name: "Gültigkeit", art: "fix", seite: "Anschreiben" },
  { id: "schluss", name: "Schlusstext", art: "anpassbar", seite: "Anschreiben" },
  { id: "gruss", name: "Grußformel und Signatur", art: "profil", seite: "Anschreiben" },
  { id: "zahlung", name: "Zahlungsbedingungen", art: "fix", seite: "Bedingungen" },
  { id: "lieferung", name: "Lieferbedingungen", art: "fix", seite: "Bedingungen" },
  // AGB und Datenschutz als Verweis statt Volltext (Entscheidung 01.12.2026)
  { id: "rechtliches", name: "Rechtliche Hinweise", art: "fix", seite: "Bedingungen" },
];

/** Platzhalter, wie sie in Texten stehen; Werte liefert fuelle() in angebot.ts */
export const PLATZHALTER = [
  "{{kunde.firma}}", "{{kunde.ansprechpartner}}", "{{projekt.bauvorhaben}}", "{{angebot.nummer}}", "{{angebot.datum}}", "{{angebot.gueltigBis}}",
  "{{bearbeiter.name}}", "{{bearbeiter.funktion}}", "{{bearbeiter.telefon}}", "{{bearbeiter.email}}",
];

export type Texte = Record<Vorlage, Record<string, string>>;

const UNTERNEHMEN = `Als österreichischer Hersteller mit langjähriger Erfahrung in Kunststoff-Rohrsystemen stehen wir seit mehr als 70 Jahren für Qualität, Verlässlichkeit und durchdachte Produktlösungen. Wir kennen die hohen Anforderungen unserer Kunden und wissen, worauf es ankommt: Produkte, auf die man sich verlassen kann, gleichbleibend hohe Qualität und einen Partner, der seine Zusagen hält.

Dafür stehen wir mit:
- **Qualität ohne Kompromisse:** Hochwertige Produkte und konsequente Qualitätsstandards für die Anforderungen der täglichen Praxis.
- **Verlässlichkeit:** Ein Partner, auf dessen Produkte und Leistungen Sie bauen können.
- **Innovation mit Weitblick:** Wir entwickeln unsere Produkte kontinuierlich weiter und setzen auf innovative Lösungen, die den Anforderungen der Praxis gerecht werden und echten Mehrwert bieten.
- **Kompetenz und Erfahrung:** Langjährige Branchenkenntnis und praxisorientierte Lösungen.
- **Partnerschaft auf Augenhöhe:** Persönliche Betreuung und direkte Unterstützung durch unser Vertriebsteam.`;

/** Gültigkeit Verarbeiter (Text des Auftraggebers vom 01.12.2026) – Bestellung über den Großhandel */
const GUELTIGKEIT = "Auf Basis Ihrer Projektanforderungen bieten wir Ihnen gerne unsere Produkte zu den nachfolgenden Konditionen an. Die im Angebot angeführten Preise bleiben bei Einhaltung der vereinbarten Rahmenbedingungen bis {{angebot.gueltigBis}} unverändert gültig. Die Bestellung und Abwicklung erfolgt dabei ganz unkompliziert über den Großhandelspartner Ihrer Wahl.";
/** Gültigkeit Großhandel: ohne den Hinweis auf den Großhandelspartner */
const GUELTIGKEIT_GH = "Die im Angebot angeführten Preise bleiben bei Einhaltung der vereinbarten Rahmenbedingungen bis {{angebot.gueltigBis}} unverändert gültig.";
const SCHLUSS = "Wir freuen uns auf die gemeinsame Umsetzung Ihres Projekts.\nBei Fragen oder für weitere Abstimmungen stehen wir Ihnen jederzeit gerne persönlich zur Verfügung.";
/** Frühere Standardtexte – unverändert gespeicherte werden beim Start durch die neuen ersetzt */
const ALT_VERARBEITER: Record<string, string> = {
  gueltigkeit: GUELTIGKEIT_GH,
  schluss: "Auf Basis Ihrer Projektanforderungen bieten wir Ihnen gerne unsere Produkte zu den nachfolgenden Konditionen an.\n\n" + SCHLUSS,
};
const GRUSS = "Freundliche Grüße\n\n\n{{bearbeiter.name}}\n{{bearbeiter.funktion}}";

/** Lieferbedingungen (Text des Auftraggebers vom 01.12.2026) – gilt für beide Vorlagen; die Verrechnung läuft immer über den Großhandel */
const LIEFERUNG = [
  "Die Lieferung der POLO-BOX erfolgt wahlweise über die Logistik des beauftragten Großhandelspartners oder als direkte Streckenlieferung durch POLOPLAST.",
  "",
  "**Lieferung über Großhandelslogistik**",
  "Die Bereitstellung der Ware erfolgt bei POLOPLAST zur Abholung durch den beauftragten Großhandelspartner. Die Weiterleitung an die Lieferadresse erfolgt im Rahmen der jeweiligen Logistik- und Liefertouren des Großhandels.",
  "Die Abholtage und logistischen Abläufe des jeweiligen Großhandelspartners sind bei der Terminplanung zu berücksichtigen und können die Gesamtlaufzeit beeinflussen.",
  "",
  "**Streckenlieferung**",
  "Bei einer Streckenlieferung erfolgt die Zustellung direkt durch POLOPLAST an die vom Auftraggeber angegebene Lieferadresse. Der Versand erfolgt mittels Spedition und wird grundsätzlich an jedem Werktag abgewickelt.",
  "Voraussetzung ist eine vollständige und rechtzeitige Bekanntgabe der Lieferadresse sowie der für die Zustellung erforderlichen Angaben.",
  "",
  "**Liefertermin**",
  "Der voraussichtliche Liefertermin wird im jeweiligen Angebot bzw. in der Auftragsbestätigung angegeben. Maßgeblich für die Terminplanung sind die gewählte Lieferart, die vereinbarten Ausführungen und die erforderlichen Vorlaufzeiten.",
  "Abweichende Liefertermine oder besondere Zustellanforderungen sind vor Auftragsabwicklung gesondert abzustimmen.",
  "",
  "**Verrechnung**",
  "Unabhängig von der gewählten Lieferart erfolgt die kaufmännische Abwicklung und Verrechnung ausschließlich über den beauftragten Großhandelspartner.",
].join("\n");
/** Zahlungsbedingungen – nur Großhandel; beim Verarbeiter entfällt der Baustein (Verrechnung steht in den Lieferbedingungen) */
const ZAHLUNG_GH = "Die Verrechnung der POLO-BOX erfolgt über den beauftragten Großhandelspartner. Es gelten die zwischen dem Großhandelspartner und POLOPLAST vereinbarten Zahlungs- und Konditionsregelungen.";
/** Platzhalter früherer Versionen – unverändert gespeicherte werden beim Start ersetzt */
const ALT_BEDINGUNGEN: Record<string, Record<string, string>> = {
  Verarbeiter: { zahlung: "[Zahlungsbedingungen – Text folgt vom Auftraggeber]", lieferung: "[Lieferbedingungen – Text folgt vom Auftraggeber]" },
  Großhandel: { zahlung: "[Zahlungsbedingungen Großhandel – Text folgt vom Auftraggeber]", lieferung: "[Lieferbedingungen Großhandel – Text folgt vom Auftraggeber]" },
};

/** Verweise statt Volltext: der Verarbeiter kauft beim Großhandel, dem Großhandel sind die AGB über den Rahmenvertrag bekannt */
const AGB_VERWEIS = "Es gelten die Allgemeinen Verkaufs-, Lieferungs- und Zahlungsbedingungen von POLOPLAST in der jeweils gültigen Fassung, abrufbar unter www.poloplast.com/agb.html. Auf Wunsch senden wir sie Ihnen gerne zu.";
const DATENSCHUTZ_VERWEIS = "Informationen zur Verarbeitung personenbezogener Daten finden Sie in unserer Datenschutzerklärung unter www.poloplast.com/datenschutz.html.";

export const STANDARD_TEXTE: Texte = {
  // Vorlage des Auftraggebers vom 30.11.2026 (Anschreiben an Verarbeiter)
  Verarbeiter: {
    betreff: "Projekt {{projekt.bauvorhaben}} – Ihr POLO-BOX Angebot",
    anfang: "vielen Dank für Ihr Interesse an unserer POLO-BOX.\nGerne bieten wir Ihnen die nachfolgend angeführten Produkte und Konditionen an.",
    unternehmen: UNTERNEHMEN,
    gueltigkeit: GUELTIGKEIT,
    schluss: SCHLUSS,
    gruss: GRUSS,
    zahlung: "",
    lieferung: LIEFERUNG,
    rechtliches: [AGB_VERWEIS, DATENSCHUTZ_VERWEIS].join("\n"),
  },
  // Großhandel: abgeleitet, Texte noch mit dem Vertrieb abstimmen
  Großhandel: {
    betreff: "Projekt {{projekt.bauvorhaben}} – Ihr POLO-BOX Projektangebot",
    anfang: "vielen Dank für Ihre Anfrage zum Projekt {{projekt.bauvorhaben}}.\nGerne bieten wir Ihnen die nachfolgend angeführten Produkte und Konditionen an.",
    unternehmen: UNTERNEHMEN,
    gueltigkeit: GUELTIGKEIT_GH,
    schluss: "Bitte geben Sie bei Bestellung die Angebotsnummer {{angebot.nummer}} an.\n\nBei Fragen oder für weitere Abstimmungen stehen wir Ihnen jederzeit gerne persönlich zur Verfügung.",
    gruss: GRUSS,
    zahlung: ZAHLUNG_GH,
    lieferung: LIEFERUNG,
    rechtliches: ["Es gelten die im Rahmenvertrag mit POLOPLAST vereinbarten Bedingungen.", DATENSCHUTZ_VERWEIS].join("\n"),
  },
};

export interface Profil { name: string; kuerzel: string; funktion: string; telefon: string; email: string }
export const LEERES_PROFIL: Profil = { name: "", kuerzel: "", funktion: "Außendienst / Gebietsleitung", telefon: "", email: "" };

/** Gespeicherte Texte auf den aktuellen Stand bringen: nur Bausteine, die noch einem früheren Standard entsprechen */
export function aktualisiereTexte(t: Texte): Texte {
  let neu = t;
  // neue Bausteine (z. B. „Rechtliche Hinweise“) mit dem Standard ergänzen, entfallene (AGB, Datenschutz) entfernen
  for (const vorlage of Object.keys(STANDARD_TEXTE) as (keyof Texte)[]) {
    const v = neu[vorlage] ?? {};
    const fehlt = Object.keys(STANDARD_TEXTE[vorlage]).filter((id) => !(id in v));
    const weg = ["agb", "datenschutz"].filter((id) => id in v);
    if (fehlt.length || weg.length) {
      const n: Record<string, string> = { ...v };
      for (const id of fehlt) n[id] = STANDARD_TEXTE[vorlage][id]!;
      for (const id of weg) delete n[id];
      neu = { ...neu, [vorlage]: n };
    }
  }
  const alt: Record<string, Record<string, string>> = { ...ALT_BEDINGUNGEN, Verarbeiter: { ...ALT_VERARBEITER, ...ALT_BEDINGUNGEN.Verarbeiter } };
  for (const [vorlage, bausteine] of Object.entries(alt)) {
    const v = neu[vorlage as keyof Texte] ?? {};
    const n = { ...v };
    for (const [id, a] of Object.entries(bausteine)) if (v[id] === a) n[id] = STANDARD_TEXTE[vorlage as keyof Texte][id]!;
    if (Object.keys(bausteine).some((id) => n[id] !== v[id])) neu = { ...neu, [vorlage]: n };
  }
  return neu;
}
