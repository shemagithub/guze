// *********************
// Role of the component: The header component
// Name of the component: Header.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 1.1
// Component call: <Header />
// *********************

import { mediaUrl } from "../config/api";
import { HiOutlineBell } from "react-icons/hi";
import { HiOutlineMenu } from "react-icons/hi";
import { useAppDispatch } from "../hooks";
import { setSidebar } from "../features/dashboard/dashboardSlice";
import { Link } from "react-router-dom";
import SearchInput from "./SearchInput";
import { useEffect, useState } from "react";
import { verifyCurrentUser } from "../api/adminUsers";
import { useCompanySettings } from "../context/CompanySettingsContext";
import { toAbsoluteMediaUrl } from "../utils/url";
import defaultLogo from "../assets/img/img-guze-menu-logo.png";
import defaultProfile from "../assets/profile.jpg";

const Header = () => {
  const dispatch = useAppDispatch();
  const [user, setUser] = useState<any>(null);
  const { settings } = useCompanySettings();

  useEffect(() => {
    let mounted = true;
    verifyCurrentUser()
      .then((u) => {
        if (mounted) setUser(u);
      })
      .catch(() => {
        if (mounted) setUser(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const displayName = user?.name || user?.Name || "User";
  const displayRole = user?.role || user?.Role || "Admin";
  const profileImage = user?.profile_image
    ? mediaUrl(`profileImage/${user.profile_image}`) || defaultProfile
    : defaultProfile;
  const logo = toAbsoluteMediaUrl(settings?.logoUrl) || defaultLogo;
  const brandName = settings?.companyName || "GUZE";

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-primary/10 bg-white">
      <div className="flex items-center justify-between px-3 py-3 sm:px-6 sm:py-4 lg:px-9 lg:py-5">
        <button
          type="button"
          className="rounded-lg p-2 transition-colors hover:bg-primary/10 xl:hidden touch-target"
          onClick={() => dispatch(setSidebar())}
          aria-label="Open menu"
        >
          <HiOutlineMenu className="text-xl text-primary" />
        </button>

        <Link to="/" className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:flex-none sm:justify-start sm:gap-3 xl:flex-none">
          <img
            src={logo}
            alt=""
            className="h-8 w-8 flex-shrink-0 object-contain sm:h-12 sm:w-12 lg:h-14 lg:w-14"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <span className="guze-brand hidden text-sm text-primary sm:block sm:text-base lg:text-lg">
            {brandName}
          </span>
        </Link>

        <div className="mx-2 hidden min-w-0 flex-1 lg:block xl:mx-6">
          <SearchInput />
        </div>

        <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
          <span className="hidden text-sm text-primary sm:block">EN</span>

          <Link
            to="/notifications"
            className="rounded-lg p-2 transition-colors hover:bg-primary/10"
            aria-label="Notifications"
          >
            <HiOutlineBell className="text-lg text-primary sm:text-xl" />
          </Link>

          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-primary/10"
          >
            <img
              src={profileImage}
              alt=""
              className="h-8 w-8 flex-shrink-0 rounded-full object-cover sm:h-10 sm:w-10"
            />
            <div className="hidden flex-col sm:flex">
              <p className="max-w-[120px] truncate text-sm font-medium text-primary">
                {displayName}
              </p>
              <p className="max-w-[120px] truncate text-xs text-primary/70">{displayRole}</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Mobile search */}
      <div className="border-t border-primary/10 px-3 py-3 sm:px-6 lg:hidden">
        <SearchInput />
      </div>
    </header>
  );
};

export default Header;
