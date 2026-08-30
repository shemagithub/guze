import { Navigate, useLocation } from "react-router-dom";
import { ReactNode, useEffect, useState } from "react";
import { verifyCurrentUser } from "../api/adminUsers";
import { getPendingAdminToken, getStoredToken } from "../utils/auth";

type Props = { children: ReactNode };

const RequireAuth = ({ children }: Props) => {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? getStoredToken() : null;
    const pendingToken = typeof window !== 'undefined' ? getPendingAdminToken() : null;

    if (!token) {
      setAllowed(false);
      setNeedsVerification(Boolean(pendingToken));
      setChecking(false);
      return;
    }

    verifyCurrentUser()
      .then((user) => {
        const role = user.role || user.Role;
        if (role === 'admin') {
          setAllowed(true);
          setNeedsVerification(false);
        } else {
          setAllowed(false);
          setNeedsVerification(false);
        }
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : '';
        if (message.toLowerCase().includes('verification')) {
          setNeedsVerification(true);
        }
        setAllowed(false);
      })
      .finally(() => setChecking(false));
  }, [location.pathname]);

  if (checking) return null;
  if (needsVerification) {
    return <Navigate to="/verify" replace state={{ from: location }} />;
  }
  if (!allowed) {
    return <Navigate to="/login" replace state={{ from: location, msg: 'Admin access required' }} />;
  }
  return <>{children}</>;
};

export default RequireAuth;
