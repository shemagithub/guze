import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { store } from "./store.ts";
import { Provider } from "react-redux";
import { CompanySettingsProvider } from "./context/CompanySettingsContext";

import { API_BASE_URL, mediaUrl } from './config/api';

// On startup, fetch public company settings and update favicon to backend logo
(() => {
  try {
    fetch(`${API_BASE_URL}/company-settings/public/basic`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const logo = data?.data?.company_logo_url as string | undefined;
        const absolute = mediaUrl(logo);
        if (!absolute) return;
        const ensureLink = (rel: string) => {
          let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
          if (!el) {
            el = document.createElement('link');
            el.setAttribute('rel', rel);
            document.head.appendChild(el);
          }
          return el;
        };
        const icon = ensureLink('icon');
        if (icon) icon.setAttribute('href', absolute);
        const apple = ensureLink('apple-touch-icon');
        if (apple) apple.setAttribute('href', absolute);
      })
      .catch(() => {});
  } catch {}
})();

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
