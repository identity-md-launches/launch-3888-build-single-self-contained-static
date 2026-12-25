/** The address after "#": which word is shown, and optionally which section to open at. */
import { normalizeWord } from "./sphere";

export const SECTIONS = ["place", "content", "everywhere", "spheres", "limits"] as const;
export type Section = (typeof SECTIONS)[number];

export function readFragment(hash: string): { word?: string; section?: Section } {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const result = normalizeWord(params.get("word") ?? "");
  const section = SECTIONS.find((s) => s === params.get("section"));
  return { ...(result.ok && { word: result.word }), ...(section && { section }) };
}

export const fragment = (word: string, section?: Section): string =>
  `#${new URLSearchParams({ word, ...(section && { section }) })}`;
