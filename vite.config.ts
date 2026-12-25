import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { GATEWAYS } from "./src/lib/gateways.ts";

// The browser itself enforces "no other servers": only the four gateways may be contacted.
// 4EVERLAND redirects each CID to its own subdomain, so that origin is listed too.
const connect = [...GATEWAYS.map((g) => `https://${g.host}`), "https://*.ipfs.4everland.io"].join(" ");
const csp = `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; connect-src ${connect}; base-uri 'none'; form-action 'none'`;

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "csp",
      apply: "build",
      transformIndexHtml: () => [
        { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: csp }, injectTo: "head-prepend" },
      ],
    },
  ],
  build: { target: "es2022", assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  test: { include: ["tests/**/*.test.ts"] },
});
