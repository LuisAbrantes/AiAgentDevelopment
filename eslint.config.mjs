import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

// O eslint-config-next 15 ainda é distribuído no formato antigo; o FlatCompat o adapta ao flat config do ESLint 9.
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", "out/**", "node_modules/**", "next-env.d.ts", "public/vendor/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default config;
