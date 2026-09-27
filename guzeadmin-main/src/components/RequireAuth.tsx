import { Navigate, useLocation } from "react-router-dom";
import { ReactNode, useEffect, useState } from "react";
import { verifyCurrentUser } from "../api/adminUsers";
import { getPendingAdminToken, getStoredToken, setStoredToken } from "../utils/auth";

type Props = { children: ReactNode };

function isAdminRole(user: { role?: string; Role?: string } | null | undefined) {
  const role = String(user?.role || user?.Role || "").trim().toLowerCase();
  return role === "admin" || role === "staff";
}

const RequireAuth = ({ children }: Props) => {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  useEffect(() => {
    const token = typeof window !== "undefined" ? getStoredToken() : null;
    const pendingToken = typeof window !== "undefined" ? getPendingAdminToken() : null;

    if (!token) {
      setAllowed(false);
      setNeedsVerification(Boolean(pendingToken));
      setChecking(false);
      return;
    }

    let cancelled = false;
    verifyCurrentUser()
      .then((user) => {
        if (cancelled) return;
        if (isAdminRole(user)) {
          setAllowed(true);
          setNeedsVerification(false);
        } else {
          setStoredToken(null);
          setAllowed(false);
          setNeedsVerification(false);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "";
        const lower = message.toLowerCase();
        if (lower.includes("verification")) {
          setNeedsVerification(true);
        } else {
          // Invalid/expired session — clear so we stop 401 spam
          setStoredToken(null);
          setNeedsVerification(false);
        }
        setAllowed(false);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  if (checking) return null;
  if (needsVerification) {
    return <Navigate to="/verify" replace state={{ from: location }} />;
  }
  if (!allowed) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, msg: "Please log in again to continue." }}
      />
    );
  }
  return <>{children}</>;
};

export default RequireAuth;
