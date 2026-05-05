import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/app/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#f9f9ff",
        foreground: "#191b23",
        surface: "#f9f9ff",
        "surface-dim": "#d8d9e3",
        "surface-bright": "#f9f9ff",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#f2f3fd",
        "surface-container": "#ecedf7",
        "surface-container-high": "#e6e7f2",
        "surface-container-highest": "#e1e2ec",
        "on-surface": "#191b23",
        "on-surface-variant": "#424754",
        "inverse-surface": "#2e3038",
        "inverse-on-surface": "#eff0fa",
        outline: "#727785",
        "outline-variant": "#c2c6d6",
        "surface-tint": "#005ac2",
        primary: "#0058be",
        "on-primary": "#ffffff",
        "primary-container": "#2170e4",
        "on-primary-container": "#fefcff",
        "inverse-primary": "#adc6ff",
        secondary: "#006c49",
        "on-secondary": "#ffffff",
        "secondary-container": "#6cf8bb",
        "on-secondary-container": "#00714d",
        tertiary: "#994100",
        "on-tertiary": "#ffffff",
        "tertiary-container": "#c05400",
        "on-tertiary-container": "#fffbff",
        error: "#ba1a1a",
        "on-error": "#ffffff",
        "error-container": "#ffdad6",
        "on-error-container": "#93000a",
        "primary-fixed": "#d8e2ff",
        "primary-fixed-dim": "#adc6ff",
        "on-primary-fixed": "#001a42",
        "on-primary-fixed-variant": "#004395",
        "secondary-fixed": "#6ffbbe",
        "secondary-fixed-dim": "#4edea3",
        "on-secondary-fixed": "#002113",
        "on-secondary-fixed-variant": "#005236",
        "tertiary-fixed": "#ffdbca",
        "tertiary-fixed-dim": "#ffb690",
        "on-tertiary-fixed": "#341100",
        "on-tertiary-fixed-variant": "#783200"
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "Manrope", "sans-serif"]
      },
      borderRadius: {
        sm: "0.25rem",
        DEFAULT: "0.5rem",
        md: "0.75rem",
        lg: "1rem",
        xl: "1.5rem",
        full: "9999px"
      },
      boxShadow: {
        ambient: "0 4px 20px rgba(0, 0, 0, 0.05)",
        "primary-soft": "0 10px 28px rgba(0, 88, 190, 0.22)"
      }
    }
  },
  plugins: []
};

export default config;
