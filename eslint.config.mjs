// Lint do sistema (Etapa 10). Rode com: npm run lint
import tseslint from "typescript-eslint";
import globals from "globals";

/** Globais do Foundry obsoletos no v13/v14: use src/foundry/compat.ts. */
const DEPRECATED_GLOBALS = [
  "$",
  "jQuery",
  "Dialog",
  "ActorSheet",
  "ItemSheet",
  "Actors",
  "Items",
  "TextEditor",
  "renderTemplate",
  "loadTemplates",
  "mergeObject",
  "duplicate",
  "getProperty",
  "setProperty",
  "expandObject",
  "flattenObject",
  "isNewerVersion",
  "randomID",
  "DocumentSheetConfig",
  "FormDataExtended",
  "HandlebarsHelpers"
].map((name) => ({ name, message: "API obsoleta no v13/v14: use src/foundry/compat.ts ou foundry.utils." }));

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "release/**", "compendia/**", "scripts/compendia/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.ts"],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // O contato com o Foundry é dinâmico; "any" é permitido, mas não pode esconder erros de verdade.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
      "no-restricted-globals": ["error", ...DEPRECATED_GLOBALS],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.name='Hooks'][arguments.0.value='renderChatMessage']",
          message: "renderChatMessage (jQuery) sai no v15: use registerChatMessageHook (renderChatMessageHTML)."
        },
        {
          selector: "MemberExpression[property.name='_onSubmit']",
          message: "_onSubmit é da ficha V1: use saveSheetForm(sheet)."
        },
        {
          selector: "MemberExpression[object.name='foundry'][property.name='appv1']",
          message: "Framework V1: acesse só pela camada de compatibilidade (src/foundry/compat.ts)."
        }
      ],
      eqeqeq: ["error", "smart"],
      "no-var": "error",
      "prefer-const": "error"
    }
  },
  {
    // A camada de compatibilidade é o único lugar que pode tocar no legado.
    files: ["src/foundry/compat.ts", "src/ui/chat/hooks.ts", "src/sheets/shared/save-form.ts"],
    rules: { "no-restricted-syntax": "off" }
  },
  {
    files: ["tests/**/*.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off", "@typescript-eslint/no-unused-vars": "off" }
  }
);
