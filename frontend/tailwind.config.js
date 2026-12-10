const tokens = require('./src/tokens.js')

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: tokens.palette.ink,
        sage: tokens.palette.sage,
        peach: tokens.palette.peach,
        coral: tokens.palette.coral,
        rose: tokens.palette.rose,
        white: tokens.palette.white,
        success: tokens.semantic.success,
        warning: tokens.semantic.warning,
        danger: tokens.semantic.danger,
        info: tokens.semantic.info,
      },
    },
  },
  plugins: [],
}
