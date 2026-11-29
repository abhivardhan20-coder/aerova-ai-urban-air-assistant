import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const eslintConfig = [
  ...next,
  ...ts,
  {
    ignores: [
      ".next/**",
      "dist/**",
      "coverage/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  // Native links work in Next and in the portable, prerendered Worker deployment.
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "@next/next/no-html-link-for-pages": "off",
    },
  },
];
export default eslintConfig;
