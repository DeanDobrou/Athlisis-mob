// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  // Text grows with the phone's font size only up to MAX_FONT_SCALE, through @/components/text.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/text.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react-native",
              importNames: ["Text", "TextInput"],
              message: "Import Text and TextInput from @/components/text, which caps the font size.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXMemberExpression[object.name='Animated'][property.name='Text']",
          message: "Use AnimatedText from @/components/text, which caps the font size.",
        },
      ],
    },
  },
]);
