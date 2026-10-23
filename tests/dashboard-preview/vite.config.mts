import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
const project = fileURLToPath(new URL("../../", import.meta.url));
const mocks = fileURLToPath(new URL("./mocks.tsx", import.meta.url));
export default defineConfig({
  root: fileURLToPath(new URL("./", import.meta.url)),
  resolve: {
    alias: [
      { find: "@/app/actions/auth", replacement: mocks },
      { find: "next/link", replacement: mocks },
      { find: "next/navigation", replacement: mocks },
      { find: "@", replacement: `${project}/src` },
    ],
  },
  oxc: { jsx: { runtime: "automatic" } },
  server: { host: "127.0.0.1", port: 3102, strictPort: true, fs: { allow: [project] } },
});
