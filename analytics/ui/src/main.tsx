import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

try {
  if (localStorage.getItem("theme") === "light") document.documentElement.classList.remove("dark");
} catch { /* storage unavailable */ }

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
