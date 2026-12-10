import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMemo, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  PoloBoxHostProvider, PoloBoxMitDatenquelle, speicherImArbeitsspeicher, useStueckliste,
  type PoloBoxHost, type Posten, type Speicher,
} from "../src";
import { testquelle } from "./testdaten";

/** Host ohne Next.js und ohne Datenbank: alles im Arbeitsspeicher */
function Umgebung({ host, children }: { host: Omit<PoloBoxHost, "solo"> & { solo?: boolean }; children: ReactNode }) {
  return <PoloBoxHostProvider value={{ solo: false, ...host }}>{children}</PoloBoxHostProvider>;
}

/** Eigenständige Betriebsart: eine Stückliste für Wand und Liste (wie die PC-Anwendung) */
type Extra = Pick<PoloBoxHost, "melde" | "preise" | "preisanzeige" | "hinweis">;
function Solo({ speicher, quelle, extra = {} }: { speicher: Speicher; quelle: ReturnType<typeof testquelle>; extra?: Extra }) {
  return (
    <PoloBoxHostProvider value={{ solo: false, speicher }}>
      <SoloInnen speicher={speicher} quelle={quelle} extra={extra} />
    </PoloBoxHostProvider>
  );
}
function SoloInnen({ speicher, quelle, extra }: { speicher: Speicher; quelle: ReturnType<typeof testquelle>; extra: Extra }) {
  const liste = useStueckliste("test-solo");
  const host = useMemo<PoloBoxHost>(() => ({ solo: true, liste, speicher, ...extra }), [liste, speicher, extra]);
  return <PoloBoxHostProvider value={host}><PoloBoxMitDatenquelle quelle={quelle} /></PoloBoxHostProvider>;
}

async function waehleVorgaben(user: ReturnType<typeof userEvent.setup>, rohrsystem = "Geberit FlowFit", bauweise = "Mauerwerk") {
  await user.selectOptions(screen.getByLabelText("Rohrsystem"), screen.getByRole("option", { name: rohrsystem }));
  await waitFor(() => expect(screen.getByLabelText("Rohrsystem")).toHaveProperty("value", "FF"));
  await user.click(screen.getByRole("button", { name: bauweise }));
}

/** Im Popup jeweils die erste Möglichkeit wählen, bis die Box feststeht */
async function klickeBisZurBox(user: ReturnType<typeof userEvent.setup>) {
  const dialog = screen.getByRole("dialog");
  for (let i = 0; i < 12; i++) {
    const fertig = within(dialog).queryByRole("button", { name: /In Liste übernehmen/ });
    if (fertig) return { dialog, fertig };
    const optionen = dialog.querySelectorAll<HTMLButtonElement>(".pbw-option");
    expect(optionen.length).toBeGreaterThan(0);
    await user.click(optionen[0]!);
  }
  throw new Error("Box nicht eindeutig");
}

const gespeicherteListe = (s: ReturnType<typeof speicherImArbeitsspeicher>, name: string) => JSON.parse(s.inhalt.get(`${name}-liste`) ?? "[]") as Posten[];

describe("POLO-BOX Konfigurator ohne Next.js und Datenbank", () => {
  it("lädt das Sortiment über die Datenquelle, Wand → Popup → Stückliste, Ablage über den Host-Speicher", async () => {
    const user = userEvent.setup();
    const quelle = testquelle();
    const speicher = speicherImArbeitsspeicher();
    render(<Umgebung host={{ speicher }}><PoloBoxMitDatenquelle quelle={quelle} /></Umgebung>);

    expect(screen.getByText(/Bitte zuerst Rohrsystem und Bauweise wählen – das gilt dann für jede Box an der Wand/)).toBeTruthy();
    await waehleVorgaben(user);
    expect(quelle.abrufe).toEqual(["FF"]);
    expect(speicher.inhalt.get("polobox-rohrsystem")).toBe("FF");
    expect(speicher.inhalt.get("polobox-wand-baukoerper")).toBe("Mauerwerk");

    await user.click(screen.getAllByRole("button", { name: "WC" })[0]!);
    expect(within(screen.getByRole("dialog")).getByRole("heading", { name: "WC" })).toBeTruthy();
    const { fertig } = await klickeBisZurBox(user);
    await user.click(fertig);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("heading", { name: /Stückliste · 1 Artikel, 1 Stück/ })).toBeTruthy();
    const liste = gespeicherteListe(speicher, "polobox-wand");
    expect(liste).toHaveLength(1);
    expect(liste[0]).toMatchObject({ element: "WC", rohrsystem: "Geberit FlowFit", menge: 1 });
    expect(liste[0]!.matchcode).toMatch(/_FF/);

    // gleiche Box am gleichen Element erhöht die Menge
    await user.click(screen.getAllByRole("button", { name: "WC" })[0]!);
    await user.click((await klickeBisZurBox(user)).fertig);
    expect(gespeicherteListe(speicher, "polobox-wand")[0]!.menge).toBe(2);
  });

  it("stellt Rohrsystem, Bauweise und Stückliste aus der Ablage wieder her (auch asynchron, z. B. SQLite)", async () => {
    const quelle = testquelle();
    const posten: Posten = { artikelnummer: "200016", matchcode: "AS12GRMEK_FF16", bezeichnung: "Testbox", element: "Wasserzähler", rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk", menge: 3 };
    const daten = new Map(Object.entries({ "polobox-rohrsystem": "FF", "polobox-wand-baukoerper": "Trockenbau", "polobox-wand-liste": JSON.stringify([posten]) }));
    const asynchron: Speicher = { lesen: async (k) => daten.get(k) ?? null, schreiben: async (k, v) => { daten.set(k, v); } };
    render(<Umgebung host={{ speicher: asynchron }}><PoloBoxMitDatenquelle quelle={quelle} /></Umgebung>);

    await waitFor(() => expect(quelle.abrufe).toEqual(["FF"]));
    await waitFor(() => expect(screen.getByLabelText("Rohrsystem")).toHaveProperty("value", "FF"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Trockenbau" }).getAttribute("aria-pressed")).toBe("true"));
    expect(screen.getByRole("heading", { name: /Stückliste · 1 Artikel, 3 Stück/ })).toBeTruthy();
  });

  it("Listenansicht (eigenständig): gemeinsame Stückliste, keine Plattform-Funktionen", async () => {
    const user = userEvent.setup();
    const speicher = speicherImArbeitsspeicher();
    render(<Solo speicher={speicher} quelle={testquelle()} />);
    await waehleVorgaben(user);
    await user.click(screen.getByRole("button", { name: "Liste" }));

    for (let i = 0; i < 12 && !screen.queryByRole("button", { name: "In Stückliste übernehmen" }); i++) {
      const offen = [...document.querySelectorAll<HTMLSelectElement>(".wz-feld select")].find((s) => !s.disabled && !s.value);
      expect(offen).toBeTruthy();
      await user.selectOptions(offen!, offen!.options[1]!);
    }
    expect(screen.queryByText("Zur Produktseite")).toBeNull();
    await user.click(screen.getByRole("button", { name: "In Stückliste übernehmen" }));
    expect(screen.getByRole("status").textContent).toMatch(/in die Stückliste übernommen/);
    expect(gespeicherteListe(speicher, "test-solo")).toHaveLength(1);
    expect(screen.getByLabelText("Projektbezeichnung")).toBeTruthy();
  });

  it("Plattform-Bausteine und Nutzungsauswertung kommen vom Host", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const verfolge = vi.fn();
      const projekt = vi.fn((_b, _d) => <span>Projekt-Formular</span>);
      render(
        <Umgebung host={{ speicher: speicherImArbeitsspeicher(), verfolge, plattform: { produktLink: () => <a href="#p">Zur Produktseite</a>, projekt } }}>
          <PoloBoxMitDatenquelle quelle={testquelle()} />
        </Umgebung>,
      );
      await waehleVorgaben(user);
      await user.click(screen.getAllByRole("button", { name: "Waschtisch" })[0]!);
      const { dialog } = await klickeBisZurBox(user);
      expect(within(dialog).getByRole("link", { name: "Zur Produktseite" })).toBeTruthy();
      expect(within(dialog).getByText("Projekt-Formular")).toBeTruthy();
      expect(projekt.mock.calls.at(-1)![1]).toMatchObject({ element: "Waschtisch", rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk" });

      await act(async () => { vi.advanceTimersByTime(3100); });
      expect(verfolge).toHaveBeenCalled();
      expect(verfolge.mock.calls.at(-1)![0]).toMatchObject({ ansicht: "wand", element: "waschtisch", rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk", treffer: 1 });
    } finally { vi.useRealTimers(); }
  });

  it("ohne Rohrsystem-Ladung bleibt die Wand gesperrt; fehlerhafte Datenquelle meldet und zeigt leeres Sortiment", async () => {
    const user = userEvent.setup();
    const onFehler = vi.fn();
    render(<Umgebung host={{ speicher: speicherImArbeitsspeicher() }}><PoloBoxMitDatenquelle quelle={{ boxen: async () => { throw new Error("offline"); } }} onFehler={onFehler} /></Umgebung>);
    expect(screen.getAllByRole("button", { name: "WC" })[0]!.getAttribute("aria-disabled")).toBe("true");
    await user.selectOptions(screen.getByLabelText("Rohrsystem"), "FF");
    await waitFor(() => expect(onFehler).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "Mauerwerk" }));
    expect(screen.getAllByRole("button", { name: /WC/ })[0]!.getAttribute("aria-label")).toBe("WC – keine passende Box");
  });

  it("PC-Anwendung: Bruttopreise aus der Preisquelle des Hosts in der Stückliste, eigener Hinweis", async () => {
    const user = userEvent.setup();
    const preise = async () => ({ preisFuer: (b: { matchcode?: string | null }) => (b.matchcode ? 123.45 : null), PREISLISTE_HINWEIS: "Preisliste Test" });
    const extra: Extra = { preisanzeige: "liste", preise, hinweis: "Datenstand: Test" };
    render(<Solo speicher={speicherImArbeitsspeicher()} quelle={testquelle()} extra={extra} />);
    await waehleVorgaben(user);
    expect(screen.getByText("Datenstand: Test")).toBeTruthy();
    expect(screen.queryByText(/Testbetrieb – Sortiment/)).toBeNull();
    for (let n = 0; n < 2; n++) {
      await user.click(screen.getAllByRole("button", { name: "WC" })[0]!);
      await user.click((await klickeBisZurBox(user)).fertig);
    }
    await waitFor(() => expect(document.querySelector(".pbw-summe-wert")?.textContent).toMatch(/246,90/));
    expect(document.querySelector(".pbw-preis")?.textContent).toMatch(/2 × .*123,45/);
    expect(screen.getByText(/Preisliste Test/)).toBeTruthy();
    expect(screen.queryByText("Bruttopreise anführen")).toBeNull();
  });

  it("eigenständige Web-Seite (Standard): keine Preise, Hinweis Testbetrieb", async () => {
    const user = userEvent.setup();
    render(<Solo speicher={speicherImArbeitsspeicher()} quelle={testquelle()} />);
    await waehleVorgaben(user);
    await user.click(screen.getAllByRole("button", { name: "WC" })[0]!);
    await user.click((await klickeBisZurBox(user)).fertig);
    expect(document.querySelector(".pbw-preis, .pbw-summe")).toBeNull();
    expect(screen.getByText("Bruttopreise anführen")).toBeTruthy();
    expect(screen.getByText(/Testbetrieb – Sortiment/)).toBeTruthy();
  });
  it("kopiert den ermittelten Matchcode in die Zwischenablage (Wand und Liste)", async () => {
    const user = userEvent.setup();
    const schreiben = vi.spyOn(navigator.clipboard, "writeText");
    render(<Umgebung host={{ speicher: speicherImArbeitsspeicher() }}><PoloBoxMitDatenquelle quelle={testquelle()} /></Umgebung>);
    await waehleVorgaben(user);
    await user.click(screen.getAllByRole("button", { name: "WC" })[0]!);
    const { dialog } = await klickeBisZurBox(user);
    const knopf = within(dialog).getByRole("button", { name: /^Matchcode .+_FF\S* in die Zwischenablage kopieren$/ });
    const matchcode = dialog.querySelector(".pbw-matchcode")!.textContent!;
    expect(within(dialog).queryByText(/Matchcode ·/)).toBeNull();
    await user.click(knopf);
    expect(schreiben).toHaveBeenCalledWith(matchcode);
    expect(await navigator.clipboard.readText()).toBe(matchcode);
    expect(within(dialog).getByText("Kopiert")).toBeTruthy();
    schreiben.mockRestore();
  });
});
