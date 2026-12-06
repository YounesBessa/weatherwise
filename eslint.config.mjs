import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    files: ["worker/**/*.js"],
    languageOptions: {
      globals: { self: "readonly" },
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/service-worker.js",
    "public/swe-worker-*.js",
    "public/*.js.map",
  ]),
]);
