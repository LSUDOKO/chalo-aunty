import "@fontsource-variable/anek-latin/wdth.css";
import "@fontsource-variable/anek-devanagari/wdth.css";
import "@fontsource-variable/anek-bangla/wdth.css";
import "@fontsource-variable/anek-tamil/wdth.css";
import "@fontsource-variable/anek-telugu/wdth.css";
import "@fontsource-variable/anek-kannada/wdth.css";
import "@fontsource-variable/anek-malayalam/wdth.css";
import "@fontsource-variable/anek-gujarati/wdth.css";
import "@fontsource-variable/anek-gurmukhi/wdth.css";
import "@fontsource-variable/anek-odia/wdth.css";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import "./styles.css";

// Only Chromium can bend the page behind a panel. Others get plain frosted glass.
if ("chrome" in window) document.documentElement.dataset.liquid = "";
createRoot(document.getElementById("root")!).render(<App />);
