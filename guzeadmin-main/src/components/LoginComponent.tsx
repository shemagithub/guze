// *********************
// Role of the component: Login component that is displayed on the login page
// Name of the component: LoginComponent.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 3.0
// Component call: <LoginComponent />
// *********************

import { FaUser, FaLock } from "react-icons/fa6";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminLogin } from "../api/adminUsers";
import { useCompanySettings } from "../context/CompanySettingsContext";

const LoginComponent = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { refresh } = useCompanySettings();

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Email and password are required");
      return;
    }
    setLoading(true);
    try {
      const data = await adminLogin(email, password);

      if (data.needsAdminVerification) {
        navigate("/verify", {
          replace: true,
          state: {
            verifyEmail: data.verifyEmail,
            adminEmail: email.trim(),
            message: "Enter the verification code sent to the authorized admin email.",
          },
        });
        return;
      }

      await refresh();
      navigate("/");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Login failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div className="flex w-full max-w-[420px] flex-col items-center gap-8 px-6">
      <h1 className="font-brand text-2xl font-bold tracking-wide text-white">USER LOGIN</h1>

      <div className="flex w-full flex-col gap-5">
        <div className="flex h-12 w-full items-center overflow-hidden rounded-full bg-white/15">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white">
            <FaUser className="text-base text-primary" />
          </div>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-w-0 flex-1 bg-transparent px-4 text-sm text-white placeholder:text-white/40 focus:outline-none"
            autoComplete="email"
          />
        </div>

        <div className="flex h-12 w-full items-center overflow-hidden rounded-full bg-white/15">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-w-0 flex-1 bg-transparent px-5 text-sm text-white placeholder:text-white/40 focus:outline-none"
            autoComplete="current-password"
          />
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white">
            <FaLock className="text-base text-primary" />
          </div>
        </div>
      </div>

      {error && <p className="w-full text-center text-sm text-red-400">{error}</p>}

      <button
        type="button"
        disabled={loading}
        onClick={handleLogin}
        className="h-12 w-full rounded-full bg-white font-brand text-sm font-bold tracking-widest text-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "LOGGING IN..." : "LOGIN"}
      </button>
    </div>
  );
};

export default LoginComponent;
