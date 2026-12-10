import type { AnchorHTMLAttributes, ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

/*
 * Designsystem – Grundkomponenten (Phase 1).
 * Styles: tokens.css + components.css. Keine Fachlogik in diesem Paket.
 */

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({ variant = "primary", block, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return <button className={cx("ui-button", className)} data-variant={variant} data-block={block ? "" : undefined} {...rest} />;
}

/** Link im Button-Stil (für next/link einfach className="ui-button" verwenden). */
export function ButtonLink({ variant = "primary", className, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant }) {
  return <a className={cx("ui-button", className)} data-variant={variant} {...rest} />;
}

export function Card({ children, className, as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" }) {
  return <Tag className={cx("ui-card", className)}>{children}</Tag>;
}

export type Tone = "info" | "success" | "warning" | "danger";

export function Alert({ tone = "info", title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  return (
    <div className="ui-alert" data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
      {title ? <strong>{title}</strong> : null}
      {children}
    </div>
  );
}

export function Badge({ tone, children }: { tone?: Tone; children: ReactNode }) {
  return <span className="ui-badge" data-tone={tone}>{children}</span>;
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ui-page-header">
      <div className="ui-row" style={{ justifyContent: "space-between" }}>
        <h1>{title}</h1>
        {actions ? <div className="ui-row">{actions}</div> : null}
      </div>
      {description ? <p>{description}</p> : null}
    </header>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="ui-empty">
      <p><strong>{title}</strong></p>
      {children}
    </div>
  );
}

/**
 * Dauerhaftes Banner in Test-Umgebungen. Im Testbetrieb werden näherungsweise
 * Echtdaten verwendet, die noch nicht fachlich freigegeben sind.
 */
export function DemoBanner() {
  return (
    <div className="ui-demo-banner" role="note">
      Testbetrieb – Inhalte noch nicht freigegeben, keine verbindlichen technischen Angaben
    </div>
  );
}

// ---------- Formularfelder ----------------------------------------------
interface FieldBase { label: string; name: string; hint?: string; error?: string }

export function TextField({ label, name, hint, error, id, ...rest }: FieldBase & InputHTMLAttributes<HTMLInputElement>) {
  const fid = id ?? `f-${name}`;
  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={fid}>{label}{rest.required ? <span aria-hidden="true"> *</span> : null}</label>
      <input id={fid} name={name} className="ui-input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, hint, error)} {...rest} />
      <FieldMeta id={fid} hint={hint} error={error} />
    </div>
  );
}

export function TextArea({ label, name, hint, error, id, ...rest }: FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fid = id ?? `f-${name}`;
  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={fid}>{label}</label>
      <textarea id={fid} name={name} className="ui-textarea" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, hint, error)} {...rest} />
      <FieldMeta id={fid} hint={hint} error={error} />
    </div>
  );
}

export function SelectField({ label, name, hint, error, id, options, placeholder, ...rest }: FieldBase & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[]; placeholder?: string }) {
  const fid = id ?? `f-${name}`;
  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={fid}>{label}{rest.required ? <span aria-hidden="true"> *</span> : null}</label>
      <select id={fid} name={name} className="ui-select" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, hint, error)} {...rest}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <FieldMeta id={fid} hint={hint} error={error} />
    </div>
  );
}

export function Checkbox({ label, name, error, id, ...rest }: { label: ReactNode; name: string; error?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  const fid = id ?? `f-${name}-${String(rest.value ?? "")}`;
  return (
    <div className="ui-field">
      <label className="ui-check" htmlFor={fid}>
        <input type="checkbox" id={fid} name={name} aria-invalid={error ? true : undefined} aria-describedby={error ? `${fid}-err` : undefined} {...rest} />
        <span>{label}</span>
      </label>
      {error ? <span id={`${fid}-err`} className="ui-field-error">{error}</span> : null}
    </div>
  );
}

function FieldMeta({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <>
      {hint ? <span id={`${id}-hint`} className="ui-hint">{hint}</span> : null}
      {error ? <span id={`${id}-err`} className="ui-field-error">{error}</span> : null}
    </>
  );
}

function describedBy(id: string, hint?: string, error?: string) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}
