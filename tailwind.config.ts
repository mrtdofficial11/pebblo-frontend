import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const hsl = (v: string) => `hsl(var(--${v}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1.25rem", sm: "2rem" }, screens: { "2xl": "1280px" } },
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      colors: {
        background: hsl("background"),
        foreground: hsl("foreground"),
        surface: hsl("surface"),
        border: hsl("border"),
        input: hsl("border"),
        ring: hsl("primary"),
        muted: { DEFAULT: hsl("muted"), foreground: hsl("muted-foreground") },
        primary: { DEFAULT: hsl("primary"), foreground: hsl("primary-foreground") },
        accent: { DEFAULT: hsl("accent"), foreground: hsl("accent-foreground") },
        destructive: { DEFAULT: hsl("critical"), foreground: hsl("primary-foreground") },
        severity: {
          critical: hsl("critical"),
          high: hsl("high"),
          medium: hsl("medium"),
          low: hsl("low"),
          pass: hsl("pass"),
        },
      },
      borderRadius: { card: "20px", input: "10px", pill: "999px" },
      maxWidth: { content: "1200px" },
      transitionTimingFunction: { out: "cubic-bezier(0.16, 1, 0.3, 1)" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 200ms ease-out",
        "accordion-up": "accordion-up 200ms ease-out",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
