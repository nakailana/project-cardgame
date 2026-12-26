import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Next.js's recommended rules (React, hooks, accessibility, TypeScript)
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // tell eslint-plugin-react the version instead of letting it detect it
  // (its detection crashes on ESLint 10)
  { settings: { react: { version: "19.2" } } },
  // the old Java term project and build output aren't part of the web app
  globalIgnores([".next/**", "legacy/**", "backend/**", "next-env.d.ts"]),
]);
