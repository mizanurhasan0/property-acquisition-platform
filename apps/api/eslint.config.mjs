import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  ...tseslint.configs.recommended,
  {
    // Integration tests assert on untyped JSON response bodies (Reply<any>); typing every
    // fixture would only duplicate the API contract already covered by the shared schemas.
    files: ["src/tests/**/*.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  prettier,
);
