import { abmelden } from "./aktionen";

export function AbmeldenKnopf() {
  return (
    <form action={abmelden}>
      <button type="submit" className="ui-button" data-variant="secondary">Abmelden</button>
    </form>
  );
}
