import { useEffect, useRef, useState, type ReactNode } from "react";

export function Hash({ hex, against }: { hex: string; against?: string }) {
  const parts = hex.match(/.{8}/g) ?? [];
  const other = against?.match(/.{8}/g);
  return (
    <code className="hash">
      {parts.map((p, i) => (other && other[i] !== p ? <mark key={i}>{p}</mark> : <span key={i}>{p}</span>))}
    </code>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

interface CopyProps { text: string; children: string; /** Label for a field that shows the text when the clipboard is refused. */ field?: string }

export function CopyButton({ text, children, field }: CopyProps) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  // The text as it was when copying failed. The live text may change every second.
  const [shown, setShown] = useState("");
  const timer = useRef(0);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const select = () => { area.current?.focus(); area.current?.select(); };
  useEffect(() => { if (shown) select(); }, [shown]);
  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
      setShown("");
    } catch {
      setState("failed");
      if (field) { setShown(text); select(); return; } // the field and its instruction stay until a copy works
    }
    timer.current = window.setTimeout(() => setState("idle"), 2500);
  };
  const failure = field ? "Copy the selected receipt text." : "Unable to copy. Select the text instead.";
  return (
    <>
      <button type="button" className="button" onClick={copy}>{children}</button>
      <span role="status" className="note">{state === "done" ? "Copied" : state === "failed" ? failure : ""}</span>
      {shown && <label className="fallback">{field}<textarea ref={area} readOnly rows={12} value={shown} spellCheck={false} /></label>}
    </>
  );
}
