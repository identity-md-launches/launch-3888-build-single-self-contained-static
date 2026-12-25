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

export function CopyButton({ text, children }: { text: string; children: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState("done"); } catch { setState("failed"); }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2500);
  };
  return (
    <>
      <button type="button" className="button" onClick={copy}>{children}</button>
      <span role="status" className="note">{state === "done" ? "Copied" : state === "failed" ? "Unable to copy. Select the text instead." : ""}</span>
    </>
  );
}
