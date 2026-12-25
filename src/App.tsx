import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import { ContentPane } from "./components/ContentPane";
import { GatewayPane } from "./components/GatewayPane";
import { SpheresPane } from "./components/SpheresPane";
import { WordPane } from "./components/WordPane";
import { nearestObject } from "./lib/catalog";
import { fragment, readFragment, type Section } from "./lib/fragment";
import { hashWord, placeFromHash, toHex } from "./lib/sphere";
import { useCopies } from "./useCopies";

const DEFAULT = "lighthouse";

/** No element carries the whole fragment as its id, so the page does the scroll and focus of an ordinary anchor. */
function openSection(section: Section | undefined, behavior: ScrollBehavior = "auto") {
  const target = section && document.getElementById(section);
  if (!target) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior });
}

export function App() {
  const [word, setWord] = useState(() => readFragment(location.hash).word ?? DEFAULT);
  const [round, setRound] = useState(0);
  const hash = useMemo(() => hashWord(word), [word]);
  const place = useMemo(() => placeFromHash(hash), [hash]);
  const { object, metres } = useMemo(() => nearestObject(place), [place]);
  const copies = useCopies(object, round);

  const choose = useCallback((next: string) => {
    setWord(next);
    history.replaceState(null, "", fragment(next));
  }, []);
  useEffect(() => {
    openSection(readFragment(location.hash).section, "instant");
    const onHash = () => {
      const { word: next, section } = readFragment(location.hash);
      if (next) setWord(next);
      openSection(section);
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const toSection = (section: Section) => ({
    href: fragment(word, section),
    // The same address again fires no hashchange, but must still scroll.
    onClick: (e: MouseEvent<HTMLAnchorElement>) => { if (e.currentTarget.hash === location.hash) openSection(section); },
  });
  const retry = () => setRound((r) => r + 1);

  return (
    <>
      <a className="skip" {...toSection("place")}>Skip to the word form</a>
      <header>
        <div className="bar">
          <a className="brand" href="./"><img src="./favicon.svg" alt="" width="28" height="28" />Name Sphere</a>
          <nav aria-label="Page"><a {...toSection("limits")}>Limits</a></nav>
        </div>
      </header>
      <main>
        <WordPane word={word} hex={toHex(hash)} place={place} object={object} onWord={choose} />
        <div className="pair">
          <ContentPane object={object} metres={metres} copies={copies} onRetry={retry} />
          <GatewayPane object={object} copies={copies} onRetry={retry} />
        </div>
        <SpheresPane word={word} wordHash={hash} object={object} />
        <section className="card" id="limits" tabIndex={-1}>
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
