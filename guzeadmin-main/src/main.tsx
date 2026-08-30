import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { store } from "./store.ts";
import { Provider } from "react-redux";
import { CompanySettingsProvider } from "./context/CompanySettingsContext";

// Ignore benign web-vitals extension errors (Chrome Web Vitals / INP tooling in VM scripts).
window.addEventListener(
  'error',
  (event) => {
    const message = String(event.message || '');
    if (
      message.includes("'startTime'") ||
      message.includes("'processingStart'") ||
      message.includes("'processingEnd'")
    ) {
      event.preventDefault();
    }
  },
  true
);

// Light mode only
document.documentElement.classList.remove("dark");
localStorage.setItem("theme", "light");

window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <CompanySettingsProvider>
        <App />
      </CompanySettingsProvider>
    </Provider>
  </React.StrictMode>
);
