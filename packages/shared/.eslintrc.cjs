/**
 * Shared package only contains type-only source. Loosen a few airbnb/ts-eslint rules
 * that would otherwise false-positive on pure `interface`/`type` files.
 */
module.exports = {
  rules: {
    '@typescript-eslint/no-redeclare': 'off',
    '@typescript-eslint/no-shadow': 'off',
  },
};
