import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";

export default defineConfig({
  ...core,
  ignorePatterns: [
    "dist/**",
    "dist-electron/**",
    "node_modules/**",
    "release/**",
    "apps/*/dist/**",
    "apps/*/dist-electron/**",
    "apps/*/release/**",
  ],
  overrides: [...(core.overrides ?? []), ...(react.overrides ?? [])],
  plugins: [...(core.plugins ?? []), ...(react.plugins ?? [])],
  rules: {
    ...core.rules,
    ...react.rules,
    // Style preferences this codebase does not follow.
    "func-style": "off",
    "jsx-a11y/prefer-tag-over-role": "off",
    "no-await-in-loop": "off",
    "no-void": "off",
    "prefer-named-capture-group": "off",
    "react-perf/jsx-no-new-function-as-prop": "off",
    "react/function-component-definition": "off",
    "react/state-in-constructor": "off",
    "typescript/method-signature-style": "off",
    "unicorn/consistent-function-scoping": "off",
    "unicorn/import-style": "off",
    "unicorn/prefer-module": "off",
    // Only matter with React Compiler, which is not used.
    "react/no-object-type-as-default-prop": "off",
    "react/todo": "off",
    // Effects here also list values that should restart them.
    "react/exhaustive-effect-dependencies": "off",
    "react/set-state-in-effect": "off",
    "max-statements": ["error", { max: 60 }],
    "no-use-before-define": ["error", { functions: false }],
  },
});
