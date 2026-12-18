"use client";

import { signIn } from "next-auth/react";

export default function OAuthButtons() {
  return (
    <div style={{ display: "grid", gap: "12px" }}>
      <button type="button" onClick={() => signIn("google", { callbackUrl: "/dashboard" })} style={oauthButtonStyle}>
        Continue with Google
      </button>
      <button type="button" onClick={() => signIn("github", { callbackUrl: "/dashboard" })} style={oauthButtonStyle}>
        Continue with GitHub
      </button>
    </div>
  );
}

const oauthButtonStyle = {
  width: "100%", padding: "14px", background: "#080d1b",
  color: "#fff", border: "1px solid #303b56", borderRadius: "9px",
  fontWeight: "bold" as const, cursor: "pointer"
};
