import { useCallback, useEffect, useMemo, useState } from "react";
import { ContentPane } from "./components/ContentPane";
import { GatewayPane } from "./components/GatewayPane";
import { SpheresPane } from "./components/SpheresPane";
import { WordPane } from "./components/WordPane";
import { nearestObject } from "./lib/catalog";
import { hashWord, normalizeWord, placeFromHash, toHex } from "./lib/sphere";
import { useCopies } from "./useCopies";

const DEFAULT = "lighthouse";

function wordFromUrl(): string {
  try {
    const result = normalizeWord(new URLSearchParams(location.hash.slice(1)).get("word") ?? "");
    return result.ok ? result.word : DEFAULT;
  } catch { return DEFAULT; }
}

export function App() {
  const [word, setWord] = useState(wordFromUrl);
  const [round, setRound] = useState(0);
  const hash = useMemo(() => hashWord(word), [word]);
  const place = useMemo(() => placeFromHash(hash), [hash]);
  const { object, metres } = useMemo(() => nearestObject(place), [place]);
  const copies = useCopies(object, round);

  const choose = useCallback((next: string) => {
    setWord(next);
    history.replaceState(null, "", `#${new URLSearchParams({ word: next })}`);
  }, []);
  useEffect(() => {
    const onHash = () => { if (location.hash.startsWith("#word=")) setWord(wordFromUrl()); };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const retry = () => setRound((r) => r + 1);

  return (
    <>
      <a className="skip" href="#place">Skip to the word form</a>
      <header>
        <div className="bar">
          <a className="brand" href="./"><img src="./favicon.svg" alt="" width="28" height="28" />Name Sphere</a>
          <nav aria-label="Page"><a href="#limits">Limits</a></nav>
        </div>
      </header>
      <main>
        <WordPane word={word} hex={toHex(hash)} place={place} object={object} onWord={choose} />
        <div className="pair">
          <ContentPane object={object} metres={metres} copies={copies} onRetry={retry} />
          <GatewayPane object={object} copies={copies} onRetry={retry} />
        </div>
        <SpheresPane word={word} wordHash={hash} object={object} />
        <section className="card" id="limits">
          <h2>What this page cannot do</h2>
          <ul className="limits">
            <li><strong>It cannot join the IPFS network itself.</strong> Four public gateways look the file up and pass it on. The hash check means you need not trust their bytes, but if they are all down, nothing loads.</li>
            <li><strong>It cannot prove separate storage.</strong> Matching hashes prove the bytes are identical. The gateways have different operators, yet they may share a source or a cache.</li>
            <li><strong>It cannot hide you from the gateways.</strong> Each one sees your IP address and the CID. Your word never leaves this browser, and the page has no analytics, cookies or keys.</li>
            <li><strong>It cannot pin anything.</strong> The IPFS project published these files and other people keep them online. If every copy goes, the CID stays correct but empty.</li>
            <li><strong>It cannot use ipfs.io or dweb.link.</strong> When tested in December 2026, both refused ordinary fetches with error 429.</li>
            <li><strong>It cannot promise two words never meet.</strong> There are 2⁴⁹ cells, so any two words share one with odds of 1 in 562,949,953,421,312.</li>
            <li><strong>It cannot replace a sundial.</strong> The clock follows the mean sun and your device’s time. The real sun runs up to about 16 minutes ahead or behind.</li>
            <li><strong>It cannot speak for other name spheres.</strong> A different rule would put the same word somewhere else. The JSON receipt names the rule used here, name-sphere/1.</li>
          </ul>
        </section>
      </main>
      <footer>Sphere S², R = 6,371,009 m. Coastlines from Natural Earth, public domain.</footer>
    </>
  );
}
