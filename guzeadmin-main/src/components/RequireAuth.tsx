import { Navigate, useLocation } from "react-router-dom";
import { ReactNode, useEffect, useState } from "react";
import { verifyCurrentUser } from "../api/adminUsers";
import { getStoredToken } from "../utils/auth";

type Props = { children: ReactNode };

const RequireAuth = ({ children }: Props) => {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? getStoredToken() : null;
    if (!token) {
      setAllowed(false);
      setChecking(false);
      return;
    }
    verifyCurrentUser()
      .then((user) => {
        const role = user.role || user.Role;
        if (role === 'admin') {
          setAllowed(true);
        } else {
          setAllowed(false);
        }
      })
      .catch(() => setAllowed(false))
      .finally(() => setChecking(false));
  }, [location.pathname]);

  if (checking) return null;
  if (!allowed) return <Navigate to="/login" replace state={{ from: location, msg: 'Admin access required' }} />;
  return <>{children}</>;
};

export default RequireAuth;
