import { useEffect, useMemo, useRef, useState } from "react";
import { OBJECTS, type PinnedObject } from "../lib/catalog";
import { GATEWAYS, gatewayUrl } from "../lib/gateways";
import type { Copies } from "../useCopies";
import { Facts } from "./ui";

export const bytesText = (n: number) => `${n.toLocaleString("en-US")} bytes`;

function Preview({ object, bytes }: { object: PinnedObject; bytes: Uint8Array }) {
  const isText = object.type.startsWith("text/");
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (isText) return;
    const next = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: object.type }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [bytes, object, isText]);
  const text = useMemo(() => (isText ? new TextDecoder().decode(bytes) : ""), [bytes, isText]);
  if (isText) return <pre tabIndex={0} aria-label={`Text of ${object.title}`}>{text}</pre>;
  return url ? <img src={url} alt={object.title} /> : null;
}

interface Props { object: PinnedObject; metres: number; copies: Copies; onRetry: () => void }

export function ContentPane({ object, metres, copies, onRetry }: Props) {
  // First gateway to return bytes that match the CID wins. Unverified bytes are never shown.
  const ready = GATEWAYS.flatMap((g) => { const c = copies[g.id]; return c?.state === "done" && c.match ? [{ g, c }] : []; })
    .sort((a, b) => a.c.ms - b.c.ms)[0];
  const pending = GATEWAYS.some((g) => copies[g.id]?.state === "loading");
  const status = useRef<HTMLParagraphElement>(null);
  // The retry button disappears once pressed, so focus moves to the line that reports the outcome.
  const retry = () => { status.current?.focus(); onRetry(); };
  return (
    <section className="card" id="content" tabIndex={-1}>
      <h2>2. Place to content</h2>
      <p>The nearest of {OBJECTS.length} pinned files is <strong>{object.title}</strong>, {Math.round(metres / 1000).toLocaleString("en-US")} km away.</p>
      <div className="preview">
        <p ref={status} role="status" tabIndex={-1} className={ready ? "note" : undefined}>
          {ready ? "Loaded. These bytes match the CID."
            : pending ? "Fetching the file from IPFS…"
            : "Unable to fetch this file. Check your connection and try again."}
        </p>
        {ready ? <Preview key={object.cid} object={object} bytes={ready.c.bytes} />
          : !pending && <button type="button" className="button" onClick={retry}>Try again</button>}
      </div>
      <Facts rows={[
        ["CIDv1", <code key="c" className="wrap">{object.cid}</code>],
        ["Fetched live from", ready ? `${ready.g.name}, ${bytesText(ready.c.bytes.length)} in ${ready.c.ms.toLocaleString("en-US")} ms` : pending ? "Waiting" : "Nowhere yet"],
        ["Published at", <span key="s" className="wrap">{object.source}</span>],
      ]} />
      <details>
        <summary>See all {OBJECTS.length} pinned files</summary>
        <ul className="objects">
          {OBJECTS.map((o) => <li key={o.cid}><a href={gatewayUrl(GATEWAYS[0], o.cid)} rel="noreferrer">{o.title}</a> <code className="wrap">{o.cid}</code></li>)}
        </ul>
      </details>
    </section>
  );
}
