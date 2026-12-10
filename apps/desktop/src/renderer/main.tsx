import "@fontsource-variable/outfit";
import "@poloplast/ui/tokens.css";
import "@poloplast/ui/components.css";
import "@poloplast/ui/werkzeuge.css";
import "@poloplast/polobox-ui/polobox.css";
import "./app.css";
import { createRoot } from "react-dom/client";
import { App } from "./app";

createRoot(document.getElementById("app")!).render(<App />);
