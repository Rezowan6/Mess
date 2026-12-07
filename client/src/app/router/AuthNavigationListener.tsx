import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import { ROUTES } from "@/shared/constants/routes";
import { AUTH_NAVIGATE_LOGIN_EVENT } from "@/shared/lib/authSync";

export const AuthNavigationListener = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleForcedLogout = () => {
      navigate(ROUTES.LOGIN, { replace: true });
    };

    window.addEventListener(AUTH_NAVIGATE_LOGIN_EVENT, handleForcedLogout);

    return () => {
      window.removeEventListener(AUTH_NAVIGATE_LOGIN_EVENT, handleForcedLogout);
    };
  }, [navigate]);

  return <Outlet />;
};
