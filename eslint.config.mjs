import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Không viết cứng chữ giao diện trong JSX: mọi chuỗi đi qua next-intl (messages/*.json).
    files: [
      "src/app/**/*.tsx",
      "src/components/**/*.tsx",
      "src/features/**/*.tsx",
    ],
    ignores: ["src/components/ui/**"],
    rules: {
      "react/jsx-no-literals": [
        "error",
        {
          noStrings: true,
          ignoreProps: true,
          allowedStrings: ["·", "/", "→", "←", "%"],
        },
      ],
    },
  },
  {
    // Điều hướng phải giữ locale: dùng bản bọc của next-intl.
    files: ["src/**/*.ts", "src/**/*.tsx"],
    ignores: ["src/i18n/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/link",
              message: "Dùng Link từ @/i18n/navigation để giữ locale.",
            },
            {
              name: "next/navigation",
              importNames: [
                "useRouter",
                "usePathname",
                "redirect",
                "permanentRedirect",
              ],
              message:
                "Dùng useRouter/usePathname/redirect từ @/i18n/navigation để giữ locale.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "src/db/migrations/**",
  ]),
]);

export default eslintConfig;
