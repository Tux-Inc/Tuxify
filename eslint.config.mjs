// @ts-check
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

// One configuration for the backend services and @tuxify/common. Formatting is
// left to Prettier (`pnpm format`), so the stylistic rules are turned off.
export default tseslint.config(
    {
        ignores: ["**/dist/**", "**/dist-test/**", "**/coverage/**", "frontend/**"],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    prettier,
    {
        files: ["backend/**/*.ts", "common/**/*.ts"],
        languageOptions: {
            globals: { ...globals.node, ...globals.vitest },
        },
        rules: {
            "@typescript-eslint/no-explicit-any": "off",
            "@typescript-eslint/no-unused-vars": [
                "error",
                { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
            ],
        },
    },
);
