/** Ungültiger oder fehlender Zugangscode: neutrale Meldung ohne Hinweis auf die Plattform. */
export default function NichtGefunden() {
  return (
    <main style={{ maxWidth: 560, margin: "15vh auto", padding: "0 24px", textAlign: "center" }}>
      <h1>Seite nicht gefunden</h1>
      <p className="ui-muted">Der Link ist ungültig oder abgelaufen.</p>
    </main>
  );
}
