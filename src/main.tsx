import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

function renderFallback(message: string) {
  const root = document.getElementById("root");
  if (!root) {
    return;
  }

  root.innerHTML = `<main class="overlay-shell"><section class="overlay-card"><div class="overlay-label">Overlay error</div><div class="overlay-message">${message}</div></section></main>`;
}

try {
  const root = document.getElementById("root");
  if (!root) {
    throw new Error("Root element was not found.");
  }

  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (error) {
  const message = error instanceof Error ? error.message : "Unable to render the app.";
  console.error("[app] render failed", error);
  renderFallback(message);
}
