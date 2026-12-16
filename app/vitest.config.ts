import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vitest/config";

// Convex Auth calculeaza hash-ul parolei cu un modul WebAssembly importat ca `import m from "x.wasm"`
// (bundler-ul Convex il transforma in WebAssembly.Module). In teste facem acelasi lucru cu un plugin mic.
function wasmModule(): Plugin {
  return {
    name: "wasm-module",
    enforce: "pre",
    load(id) {
      const file = id.split("?")[0];
      if (!file.endsWith(".wasm")) return null;
      const base64 = readFileSync(file).toString("base64");
      return `const bytes = Uint8Array.from(atob(${JSON.stringify(base64)}), (c) => c.charCodeAt(0));\nexport default new WebAssembly.Module(bytes);`;
    },
  };
}

// Testele backend-ului (convex/*.test.ts) ruleaza cu convex-test, intr-un mediu edge-runtime (ca functiile Convex).
export default defineConfig({
  plugins: [wasmModule()],
  test: {
    environment: "edge-runtime",
    include: ["convex/**/*.test.ts"],
    // Convex Auth verifica emitentul token-urilor dupa aceste variabile (in deployment le seteaza Convex)
    env: { CONVEX_CLOUD_URL: "http://127.0.0.1:3210", CONVEX_SITE_URL: "http://127.0.0.1:3211" },
    server: { deps: { inline: ["convex-test", "@convex-dev/auth", "password-hash-wasm"] } },
  },
});
