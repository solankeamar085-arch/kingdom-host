export default function RegisterPage() {
  return (
    <main style={{
      minHeight: "100vh", background: "#080b16", color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px", fontFamily: "Arial, sans-serif"
    }}>
      <div style={{
        width: "100%", maxWidth: "440px", background: "#111729",
        border: "1px solid #26314b", borderRadius: "18px",
        padding: "32px", boxSizing: "border-box"
      }}>
        <a href="/" style={{ color: "#9c8cff", textDecoration: "none" }}>← KINGDOM HOST</a>
        <h1 style={{ marginTop: "28px" }}>Create your Kingdom account.</h1>
        <p style={{ color: "#9aa7c2" }}>Join Kingdom HOST and get started.</p>

        <button type="button" style={oauthButtonStyle}>Continue with Google — Coming Soon</button>
        <button type="button" style={oauthButtonStyle}>Continue with GitHub — Coming Soon</button>

        <div style={{ textAlign: "center", color: "#68758e", margin: "20px 0" }}>OR SIGN UP WITH EMAIL</div>
        <form>
          <label>Username</label>
          <input type="text" placeholder="Choose a username" required style={inputStyle} />
          <label>Email Address</label>
          <input type="email" placeholder="you@example.com" required style={inputStyle} />
          <label>Password</label>
          <input type="password" placeholder="Create a password" required style={inputStyle} />
          <button type="button" style={buttonStyle}>Create Account — Coming Soon</button>
        </form>

        <p style={{ color: "#9aa7c2", textAlign: "center", marginTop: "24px" }}>
          Already have an account? <a href="/login" style={{ color: "#a99aff" }}>Login</a>
        </p>
        <p style={{ color: "#68758e", fontSize: "12px", textAlign: "center" }}>
          Signup and Google/GitHub authentication are UI previews only. Secure authentication backend is not connected yet.
        </p>
      </div>
    </main>
  );
}

const inputStyle = {
  display: "block", width: "100%", boxSizing: "border-box" as const,
  padding: "14px", margin: "12px 0 22px", background: "#080d1b",
  border: "1px solid #303b56", borderRadius: "9px", color: "#fff"
};

const oauthButtonStyle = {
  width: "100%", padding: "14px", marginTop: "12px", background: "#080d1b",
  color: "#fff", border: "1px solid #303b56", borderRadius: "9px",
  fontWeight: "bold" as const, cursor: "pointer"
};

const buttonStyle = {
  width: "100%", padding: "15px", background: "#7663f5", color: "#fff",
  border: "none", borderRadius: "9px", fontWeight: "bold" as const, cursor: "pointer"
};