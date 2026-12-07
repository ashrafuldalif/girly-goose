/* Entry point — SPA shell mounts here (see index.html: <div id="root">). */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AppProvider } from "./context/AppProvider.jsx";

import "./styles/global.css";
import "./styles/home.css";
import "./styles/motion.css";
import "./styles/cinematic.css";
import "./styles/editorial.css";
import "./admin/admin.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>
);
