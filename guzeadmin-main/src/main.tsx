import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { store } from "./store.ts";
import { Provider } from "react-redux";
import { CompanySettingsProvider } from "./context/CompanySettingsContext";

// On startup, fetch public company settings and update favicon to backend logo
(() => {
  const toAbsoluteMediaUrl = (input?: string | null): string | undefined => {
    if (!input) return undefined;
    const url = String(input).trim();
    if (!url) return undefined;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    if (url.startsWith('/')) return `https://backend.guzekustomz.com${url}`;
    if (url.startsWith('logoImage/') || url.startsWith('profileImage/') || url.startsWith('memberImage/')) {
      return `https://backend.guzekustomz.com/${url}`;
    }
    return url;
  };

  try {
    fetch('https://backend.guzekustomz.com/api/company-settings/public/basic')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const logo = data?.data?.company_logo_url as string | undefined;
        const absolute = toAbsoluteMediaUrl(logo);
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

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <CompanySettingsProvider>
        <App />
      </CompanySettingsProvider>
    </Provider>
  </React.StrictMode>
);
