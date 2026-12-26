import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gnb: "#111b3d",
        tabbar: "#1b2a57",
        tabactive: "#1976d2",
        tabhover: "#233770",
      },
    },
  },
  plugins: [],
};
export default config;
