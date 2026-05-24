import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17201a",
        paper: "#f8faf7",
        line: "#d9e3d3",
        accent: "#2f7d57",
        caution: "#9a5b12"
      }
    }
  },
  plugins: []
};

export default config;
