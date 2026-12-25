import { useEffect, useState, type FormEvent } from "react";
import type { PinnedObject } from "../lib/catalog";
import { LUNES, normalizeWord, type Place } from "../lib/sphere";
import { Globe } from "./Globe";
import { Facts, Hash } from "./ui";

const EXAMPLES = ["ocean", "bread", "café"];
export const ns = (v: number) => `${Math.abs(v).toFixed(6)}° ${v < 0 ? "S" : "N"}`;
export const ew = (v: number) => `${Math.abs(v).toFixed(6)}° ${v < 0 ? "W" : "E"}`;

interface Props { word: string; hex: string; place: Place; object: PinnedObject; onWord: (word: string) => void }

export function WordPane({ word, hex, place, object, onWord }: Props) {
  const [text, setText] = useState(word);
  const [error, setError] = useState("");
  useEffect(() => setText(word), [word]);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = normalizeWord(text);
    if (!result.ok) {
      setError(result.error);
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    setError("");
    setText(result.word);
    onWord(result.word);
  };
  const choose = (w: string) => { setError(""); setText(w); onWord(w); };
  const lune = LUNES[place.lune].name;
  const map = `https://www.openstreetmap.org/?mlat=${place.mapLat.toFixed(6)}&mlon=${place.lon.toFixed(6)}#map=5/${place.mapLat.toFixed(4)}/${place.lon.toFixed(4)}`;
  return (
    <section className="card word-pane" id="place" tabIndex={-1}>
      <div className="intro">
        <h1>Every word has a <em>place</em></h1>
        <p className="lede">Type a word to find its exact spot on a perfect sphere, then fetch the real IPFS file nearest to it. No server of ours is involved.</p>
        <form onSubmit={submit} noValidate>
          <label htmlFor="word">Your word</label>
          <div className="field">
            <input id="word" name="word" type="text" value={text} onChange={(e) => setText(e.target.value)}
              autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
              aria-invalid={error ? true : undefined} aria-describedby="word-error" />
            <button type="submit" className="button primary">Find its place</button>
          </div>
          <p id="word-error" className="error" role="alert">{error}</p>
          <div className="examples">
            <span>Or try</span>
            {EXAMPLES.map((w) => <button key={w} type="button" className="button small" onClick={() => choose(w)}>{w}</button>)}
          </div>
        </form>
      </div>
      <div className="result">
        <h2>1. One word, one place</h2>
        <p role="status" className="answer"><bdi>“{word}”</bdi> is at <strong>{ns(place.lat)}, {ew(place.lon)}</strong> in the {lune} lune.</p>
      </div>
      <figure>
        <Globe place={place} object={object.place} animate
          label={`Globe centred on ${ns(place.lat)}, ${ew(place.lon)}, in the ${lune} lune. A line runs to the nearest file.`} />
        <figcaption>
          {LUNES.map((l, i) => <span key={l.name} className={i === place.lune ? "here" : undefined}><i className={`swatch lune-bg-${i}`} />{l.name}{i === place.lune && <b className="sr"> (this word is here)</b>}</span>)}
        </figcaption>
      </figure>
      <div className="readout">
        <Facts rows={[
          ["SHA-256 of the word", <Hash key="h" hex={hex} />],
          ["Exact height z / R", place.zExact],
          ["Exact longitude, degrees", place.lonExact],
          ["Cell, of 2⁴⁹", place.cell.toLocaleString("en-US")],
        ]} />
        <p className="note">The first 49 bits of the hash choose one of 2⁴⁹ equal cells of about 0.906 m² each. Height and longitude are exact; the latitude above is rounded. <a href={map} rel="noreferrer">See this place on OpenStreetMap</a></p>
      </div>
    </section>
  );
}
