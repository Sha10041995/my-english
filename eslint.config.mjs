import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "tools/tts/node_modules/**", "node_modules/**", "next-env.d.ts", "playwright-report/**", "test-results/**"] },
  { rules: { "react-hooks/set-state-in-effect": "off" } },
];

export default config;
