const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: globals.node,
    },
    rules: {
      // Taking a field out to leave it behind is how one is dropped
      "no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
];
