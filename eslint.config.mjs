import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Sibling git worktrees carry their own build output (.worktrees/*/.next).
    // The ".next/**" pattern only matches the top level, so ignore nested
    // worktree builds explicitly — otherwise eslint lints generated vendor JS
    // and reports thousands of false errors.
    ".worktrees/**",
  ]),
]);

export default eslintConfig;
