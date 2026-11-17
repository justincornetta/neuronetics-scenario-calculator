import React, { lazy, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";

// Cloud accounts are parked while the calculator is being tested. Do not import
// the Supabase client in browser-only mode: even an old session stays offline.
const CloudWorkspace =
  import.meta.env.VITE_ENABLE_CLOUD === "true"
    ? lazy(() =>
        import("./CloudApp.jsx").then((module) => ({
          default: module.CloudApp,
        })),
      )
    : null;

function LocalWorkspace() {
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has("invite") || url.searchParams.has("type")) {
      url.searchParams.delete("invite");
      url.searchParams.delete("type");
      history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }, []);
  return (
    <App
      accountBar={
        <div className="account-bar">
          <strong>Browser-only workspace</strong>
          <span>
            No sign-in needed. Changes stay in this browser. Use Export to keep
            a backup.
          </span>
        </div>
      }
    />
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {CloudWorkspace ? (
      <Suspense fallback={<p>Opening workspace…</p>}>
        <CloudWorkspace />
      </Suspense>
    ) : (
      <LocalWorkspace />
    )}
  </React.StrictMode>,
);
