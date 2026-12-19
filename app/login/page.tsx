
import OAuthButtons from "../components/oauth-buttons";

export default function LoginPage() {
  return (
    <main style={{
      minHeight: "100vh",
      background: "#080b16",
      color: "#fff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "420px",
        background: "#111729",
        border: "1px solid #26314b",
        borderRadius: "18px",
        padding: "32px",
        boxSizing: "border-box"
      }}>
        <a href="/" style={{
          color: "#9c8cff",
          textDecoration: "none"
        }}>
          ← KINGDOM HOST
        </a>

        <h1 style={{ marginTop: "30px" }}>
          Welcome back.
        </h1>

        <p style={{ color: "#9aa7c2" }}>
          Login to your Kingdom account.
        </p>

        <OAuthButtons />

        <div style={{ color: "#68758e", textAlign: "center", margin: "20px 0" }}>OR LOGIN WITH EMAIL</div>
        <form>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="you@example.com"
            required
            style={inputStyle}
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Your password"
            required
            style={inputStyle}
          />

          <button type="button" style={buttonStyle}>
            Login — Coming Soon
          </button>
        </form>

        <p style={{
          color: "#9aa7c2",
          textAlign: "center",
          marginTop: "24px"
        }}>
          New here? <a href="/register"
          style={{ color: "#a99aff" }}>
            Create Account
          </a>
        </p>

        <p style={{
          color: "#68758e",
          fontSize: "12px",
          textAlign: "center"
        }}>
          GitHub sign-in is available when its OAuth credentials are configured. Email/password login is shown here but still needs a secure backend and database.
        </p>
      </div>
    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "14px",
  margin: "12px 0 22px",
  background: "#080d1b",
  border: "1px solid #303b56",
  borderRadius: "9px",
  color: "#fff"
};

const buttonStyle = {
  width: "100%",
  padding: "15px",
  background: "#7663f5",
  color: "#fff",
  border: "none",
  borderRadius: "9px",
  fontWeight: "bold" as const,
  cursor: "pointer"
};
