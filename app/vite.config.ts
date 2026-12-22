// Builds the web app into app/dist.
// The target equals "target" in tsconfig.base.json, so the code that is type-checked is the code that ships.
// The list of supported browsers is not decided yet (docs/STACK.md).
import { defineConfig } from "vite";

export default defineConfig({
  build: { target: "es2024" },
});
