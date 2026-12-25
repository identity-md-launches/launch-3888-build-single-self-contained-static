import { useMemo, useState } from "react";
import type { PinnedObject } from "../lib/catalog";
import { flipOneBit, GATEWAYS, gatewayUrl, sameBytes, type Copy, type Gateway } from "../lib/gateways";
import { hashBytes, toHex } from "../lib/sphere";
import type { Copies } from "../useCopies";
import { bytesText } from "./ContentPane";
import { CopyButton, Hash } from "./ui";

const Mark = ({ ok }: { ok: boolean }) => (
  <svg className="mark" viewBox="0 0 16 16" aria-hidden="true"><path d={ok ? "M3 8.5 6.5 12 13 4.5" : "M4 4l8 8M12 4l-8 8"} /></svg>
);

function Status({ copy }: { copy: Copy }) {
  if (copy.state === "loading") return <span className="status">Fetching…</span>;
  if (copy.state === "failed") return <span className="status bad"><Mark ok={false} />{copy.reason}</span>;
  return copy.match
    ? <span className="status good"><Mark ok />Same bytes</span>
    : <span className="status bad"><Mark ok={false} />Different bytes</span>;
}

function Row({ g, copy, expected }: { g: Gateway; copy: Copy; expected: string }) {
  return (
    <li className="copy">
      <span className="who">{g.name} <span className="host">{g.host}</span></span>
      <Status copy={copy} />
      {copy.state === "done" && <><Hash hex={copy.sha} against={expected} /><span className="note">{bytesText(copy.bytes.length)} in {copy.ms.toLocaleString("en-US")} ms</span></>}
    </li>
  );
}

interface Props { object: PinnedObject; copies: Copies; onRetry: () => void }

export function GatewayPane({ object, copies, onRetry }: Props) {
  const [tampered, setTampered] = useState(false);
  const expected = toHex(object.digest);
  const list = GATEWAYS.map((g) => ({ g, copy: copies[g.id] ?? ({ state: "loading" } as Copy) }));
  // In order of arrival, so a slower gateway never displaces the pair being compared.
  const verified = list.flatMap(({ g, copy }) => (copy.state === "done" && copy.match ? [{ g, copy }] : []))
    .sort((a, b) => a.copy.ms - b.copy.ms);
  const good = verified.map(({ copy }) => copy);
  const pair = verified.slice(0, 2);
  const rest = list.filter(({ g }) => !pair.some((p) => p.g === g));
  const altered = list.filter(({ copy }) => copy.state === "done" && !copy.match).length;
  const waiting = list.filter(({ copy }) => copy.state === "loading").length;
  const first = good[0];
  const proven = !!first && good.length > 1 && good.every((c) => sameBytes(c.bytes, first.bytes));
  const flipped = useMemo(() => (tampered && first ? toHex(hashBytes(flipOneBit(first.bytes))) : ""), [tampered, first]);

  const verdict = proven
    ? `${good.length} of ${GATEWAYS.length} gateways returned the same ${bytesText(first.bytes.length)}.`
    : waiting ? "Asking four separate operators for one CID."
    : good.length === 1 ? "Only one gateway returned bytes that match the CID. Two matching copies are needed to compare. Fetch again."
    : "No gateway returned this file. Check your connection and fetch again.";
  const command = `curl -sL ${gatewayUrl(GATEWAYS[0], object.cid)} | sha256sum`;
  return (
    <section className="card" id="everywhere" tabIndex={-1}>
      <h2>3. Same bytes everywhere</h2>
      <p role="status" className={proven ? "answer proven" : "answer"}>
        {proven && <Mark ok />}<span>{verdict}{altered > 0 && ` ${altered} sent different bytes, which were rejected.`}</span>
      </p>
      <div className="copies">
        <div className="copy"><span className="who">SHA-256 inside the CID</span><Hash hex={expected} /></div>
        <ul className="versus" aria-label="First two matching copies">
          {[0, 1].map((i) => pair[i]
            ? <Row key={i} {...pair[i]} expected={expected} />
            : <li key={i} className="copy empty"><span className="note">{waiting ? "Waiting for a matching copy…" : "No matching copy."}</span></li>)}
        </ul>
        <ul aria-label="Other gateways">
          {rest.map(({ g, copy }) => <Row key={g.id} g={g} copy={copy} expected={expected} />)}
          {flipped && <li className="copy"><span className="who">Our copy, one bit flipped</span><Status copy={{ state: "done", bytes: new Uint8Array(), sha: flipped, match: false, ms: 0 }} /><Hash hex={flipped} against={expected} /></li>}
        </ul>
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={onRetry}>Fetch again</button>
        <button type="button" className="button" aria-pressed={tampered} disabled={!first} onClick={() => setTampered(!tampered)}>Flip one bit</button>
      </div>
      <details>
        <summary>Check it without this page</summary>
        <pre className="command">{command}</pre>
        <p className="note">The output must start with {expected.slice(0, 8)} and match the first hash above.</p>
        <div className="actions"><CopyButton text={command}>Copy command</CopyButton></div>
      </details>
    </section>
  );
}
