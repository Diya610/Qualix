export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { base: "#0E1424", panel: "#151D31", line: "#27324F", mute: "#94A1C0", violet: "#7C6CF6", blue: "#4EA1FF", pass: "#3DD68C", fail: "#FF6B7A" },
    fontFamily: { sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"], mono: ['"IBM Plex Mono"', "monospace"] },
  } },
};
