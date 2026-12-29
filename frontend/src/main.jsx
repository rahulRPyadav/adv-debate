import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App.jsx";

import { ThemeProvider } from "./context/ThemeContext";
import { PWAProvider } from "./context/PWAContext";
import PWAUpdatePrompt from "./components/common/PWAUpdatePrompt";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <PWAProvider>

        <App />

        <PWAUpdatePrompt />

      </PWAProvider>
    </ThemeProvider>
  </StrictMode>
);