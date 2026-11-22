import { createClient } from "@supabase/supabase-js";
// Read the address before the Supabase client consumes it: a password-reset
// email link lands with #...type=recovery, and an expired or reused link with
// #error=...
const landingHash = new URLSearchParams(
  typeof location === "undefined" ? "" : location.hash.slice(1),
);
export const resetLanding = landingHash.get("type") === "recovery";
export const resetLinkError = landingHash.get("error")
  ? landingHash.get("error_code") === "otp_expired"
    ? "That reset link has expired or was already used. Request a new one below."
    : "That reset link didn’t work. Request a new one below."
  : "";
export const cloudConfigured = !!(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);
export const supabase = cloudConfigured
  ? createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    )
  : null;
export async function cloudCall(action, body = {}) {
  const session = (await supabase.auth.getSession()).data.session;
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scenario-api`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: JSON.stringify({ action, ...body }),
      signal: AbortSignal.timeout(20000),
    },
  );
  const data = await response.json();
  if (!response.ok) {
    const error = Error(data.error || "Could not reach your cloud workspace.");
    error.conflict = !!data.conflict;
    error.needsShare = !!data.needsShare;
    error.field = data.field || "";
    error.status = response.status;
    throw error;
  }
  return data;
}
