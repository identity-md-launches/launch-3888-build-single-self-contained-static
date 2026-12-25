import { useEffect, useMemo, useState } from "react";
import type { PinnedObject } from "../lib/catalog";
import { angleToDms, clockAngle, DEN, meanNoon, secondsToHms } from "../lib/clock";
import { ladderReceipt } from "../lib/ladder";
import { LUNES, placeFromHash, toHex } from "../lib/sphere";
import { Globe } from "./Globe";
import { CopyButton, Facts, Hash } from "./ui";
import { ew, ns } from "./WordPane";

/** Whole UTC seconds, stepping on the second, until held. */
function useSeconds(held: boolean): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    if (held) return;
    let timer = 0;
    const tick = () => {
      setNow(Math.floor(Date.now() / 1000));
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, [held]);
  return now;
}

const TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

function Dial({ turn, label }: { turn: number; label: string }) {
  return (
    <svg className="dial" viewBox="0 0 200 200" role="img" aria-label={label}>
      <circle className="face" cx="100" cy="100" r="94" />
      <path className="night" d="M6 100A94 94 0 0 0 194 100Z" />
      {TICKS.map((a) => <path key={a} className="tick" transform={`rotate(${a} 100 100)`} d={a % 90 ? "M100 10V20" : "M100 10V28"} />)}
      <g transform={`rotate(${turn * 360 + 180} 100 100)`}><path className="hand" d="M100 100V44" /><circle className="sun" cx="100" cy="36" r="13" /></g>
      <circle cx="100" cy="100" r="5" />
    </svg>
  );
}

function Path({ word }: { word: string }) {
  const step = 200 / word.length;
  const y = (d: string) => 184 - Number(d) * 24;
  const line = [...word].map((d, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${y(d)}H${((i + 1) * step).toFixed(1)}`).join("");
  return (
    <svg className="path" viewBox="0 0 200 200" role="img" aria-label={`Path of ${word.length} steps with digits ${[...word].join(" ")}`}>
      {Array.from({ length: 8 }, (_, d) => <path key={d} className="rail" d={`M0 ${184 - d * 24}H200`} />)}
      <path className="fill" d={`${line}V200H0Z`} />
      <path className="walk" d={line} />
    </svg>
  );
}

interface Props { word: string; wordHash: Uint8Array; object: PinnedObject }

export function SpheresPane({ word, wordHash, object }: Props) {
  const [source, setSource] = useState<"word" | "file">("word");
  const [held, setHeld] = useState(false);
  const now = useSeconds(held);
  const hash = source === "word" ? wordHash : object.digest;
  const place = useMemo(() => placeFromHash(hash), [hash]);
  const ladder = useMemo(() => ladderReceipt(place.cell), [place]);
  const angle = clockAngle(place, BigInt(now));
  const turn = Number(angle) / (1_296_000 * Number(DEN));
  const noon = meanNoon(place);
  const utc = new Date(now * 1000).toISOString().replace(".000", "");
  const receipt = JSON.stringify({
    rule: "name-sphere/1", subject: source === "word" ? word : object.cid, sha256: toHex(hash), cell49: place.cell.toString(),
    place: { zOverR: place.zExact, longitudeDegrees: place.lonExact, lune: LUNES[place.lune].name },
    moment: {
      sampledUtc: utc, sampledUnixSecond: now,
      clockAngleArcsecNumerator: angle.toString(), clockAngleArcsecDenominator: DEN.toString(),
      meanNoonUtcSecondsTimes2pow19: noon.toString(), rateArcsecPerSecond: 15,
    },
    path: { weights: "t(n) of 4+sqrt(15)", word: ladder.word },
  }, null, 2);
  const receiptKey = `${source} ${word}`; // a revealed receipt must not outlive its subject
  return (
    <section className="card" id="spheres" tabIndex={-1}>
      <h2>4. Three spheres, one hash</h2>
      <fieldset>
        <legend>Read the hash of</legend>
        {(["word", "file"] as const).map((s) => (
          <label key={s}><input type="radio" name="source" checked={source === s} onChange={() => setSource(s)} /><span>{s === "word" ? <>the word <bdi>“{word}”</bdi></> : <>the file “{object.title}”</>}</span></label>
        ))}
      </fieldset>
      <Hash hex={toHex(hash)} />
      <p className="note">The clock turns exactly 15 arcseconds per second, 240 seconds per degree. The path spells the 49-bit cell in the ladder weights 1, 8, 63, 496, 3905 and up, largest first.</p>
      <div className="three">
        <article>
          <h3>Place</h3>
          <Globe place={place} label={`Globe centred on ${ns(place.lat)}, ${ew(place.lon)}`} />
          <p className="big">{LUNES[place.lune].name} lune</p>
          <Facts rows={[["Latitude", ns(place.lat)], ["Longitude", ew(place.lon)]]} />
        </article>
        <article>
          <h3>Moment</h3>
          <Dial turn={turn} label="Solar clock dial. Noon is at the top, midnight at the bottom." />
          <p className="big">{secondsToHms(turn * 86_400)} solar time</p>
          <Facts rows={[
            ["Clock angle (approx.)", angleToDms(angle)],
            ["Exact angle", `${angle.toLocaleString("en-US")} / ${DEN.toLocaleString("en-US")} arcseconds`],
            ["Sampled at, UTC", utc.replace("T", " ").replace("Z", "")],
            ["Mean noon, UTC", secondsToHms(Number(noon) / Number(DEN))],
          ]} />
          <button type="button" className="button small" aria-pressed={held} onClick={() => setHeld(!held)}>Hold the clock</button>
        </article>
        <article>
          <h3>Path</h3>
          <Path word={ladder.word} />
          <p className="big digits">{ladder.word}</p>
          <Facts rows={[
            ["Adds back to the cell", ladder.sums ? "Yes" : "No"],
            ["Spelling is canonical", ladder.legal ? "Yes" : "No"],
            ["x² − 15t² = 1 on each rung", ladder.pell ? "Yes" : "No"],
          ]} />
        </article>
      </div>
      <details>
        <summary>See the full ladder receipt</summary>
        <div className="scroll" tabIndex={0} role="region" aria-label="Ladder receipt">
          <table>
            <thead><tr><th scope="col">Weight</th><th scope="col">Digit</th><th scope="col">Carried down</th></tr></thead>
            <tbody>{ladder.steps.map((s) => <tr key={String(s.weight)}><td>{s.weight.toLocaleString("en-US")}</td><td>{s.digit}</td><td>{s.carried.toLocaleString("en-US")}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="actions"><CopyButton key={receiptKey} text={receipt} field="Receipt as JSON">Copy receipt as JSON</CopyButton></div>
      </details>
    </section>
  );
}
