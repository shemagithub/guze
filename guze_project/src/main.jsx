import React from "react";
import ReactDOM from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import ProductProvider from "~contexts/ProductContext.jsx";
import SidebarProvider from "~contexts/SidebarContext.jsx";
import CartProvider from "~contexts/CartContext.jsx";

function routerBasename() {
  const base = import.meta.env.BASE_URL || "/";
  if (base === "./" || base === "." || base === "/") return undefined;
  return base.replace(/\/$/, "");
}

window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <HelmetProvider>
    <SidebarProvider>
      <CartProvider>
        <ProductProvider>
          <React.StrictMode>
            <BrowserRouter basename={routerBasename()}>
              <App />
            </BrowserRouter>
          </React.StrictMode>
        </ProductProvider>
      </CartProvider>
    </SidebarProvider>
  </HelmetProvider>
);
