// *********************
// Role of the component: Sidebar component that displays the sidebar navigation
// Name of the component: Sidebar.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 2.0
// Component call: <Sidebar />
// *********************

import { HiLogin } from "react-icons/hi";
import { HiOutlineDevicePhoneMobile } from "react-icons/hi2";
import { HiOutlineTruck } from "react-icons/hi";
import { HiOutlineStar } from "react-icons/hi";
import { useAppDispatch, useAppSelector } from "../hooks";
import { HiOutlineX } from "react-icons/hi";
import { setSidebar } from "../features/dashboard/dashboardSlice";
import { HiOutlineUser } from "react-icons/hi";
import { useNavigate } from "react-router-dom";
import { HiChartBar } from "react-icons/hi2";
import {
  HiOutlineCog6Tooth,
  HiOutlinePhone,
  HiOutlinePaintBrush,
  HiOutlineCalendar,
  HiOutlineArrowPath,
  HiOutlineBanknotes,
  HiOutlineTicket,
  HiOutlineClipboardDocument,
  HiOutlineMapPin,
  HiOutlineGlobeAlt,
  HiOutlineEnvelope,
} from "react-icons/hi2";
import { HiPhoto } from "react-icons/hi2";
import NavItem from "./NavItem";
import { useCompanySettings } from "../context/CompanySettingsContext";
import { toAbsoluteMediaUrl } from "../utils/url";
import defaultLogo from "../assets/img/img-guze-menu-logo.png";

const iconClass = "text-xl";

const Sidebar = () => {
  const { isSidebarOpen } = useAppSelector((state) => state.dashboard);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { settings } = useCompanySettings();

  const brandName = settings?.companyName || "GUZE";
  const logoUrl = toAbsoluteMediaUrl(settings?.logoUrl) || defaultLogo;

  const social = settings?.socialMedia;

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 xl:hidden"
          onClick={() => dispatch(setSidebar())}
          aria-hidden
        />
      )}

      <aside
        className={`sidebar-panel z-50 flex w-[260px] shrink-0 flex-col bg-primary font-sans text-white transition-transform duration-300 ease-in-out max-xl:fixed max-xl:inset-y-0 max-xl:left-0 max-xl:h-screen max-xl:max-h-screen xl:sticky xl:top-0 xl:h-full xl:max-h-full xl:self-start xl:translate-x-0 ${
          isSidebarOpen ? "max-xl:translate-x-0" : "max-xl:-translate-x-full"
        }`}
      >
        {/* Mobile close */}
        <div className="flex justify-end p-3 xl:hidden">
          <button
            type="button"
            onClick={() => dispatch(setSidebar())}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10"
            aria-label="Close menu"
          >
            <HiOutlineX className="text-xl" />
          </button>
        </div>

        {/* Logo */}
        <div className="shrink-0 flex items-center gap-3 px-6 pb-4 pt-2 xl:pt-6">
          <img
            src={logoUrl}
            alt=""
            className="h-9 w-9 shrink-0 object-contain brightness-0 invert"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <span className="guze-brand truncate text-lg text-white">{brandName}</span>
        </div>

        {/* Navigation */}
        <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden py-4 pb-2">
          <ul className="m-0 flex flex-col gap-0.5 overflow-visible p-0">
            <NavItem to="/" icon={<HiChartBar className={iconClass} />} label="Dashboard" />
            <NavItem
              to="/products"
              icon={<HiOutlineDevicePhoneMobile className={iconClass} />}
              label="Products"
            />
            <NavItem
              to="/orders"
              icon={<HiOutlineTruck className={iconClass} />}
              label="Orders"
            />
            <NavItem
              to="/returns"
              icon={<HiOutlineArrowPath className={iconClass} />}
              label="Returns"
            />
            <NavItem
              to="/transactions"
              icon={<HiOutlineBanknotes className={iconClass} />}
              label="Transactions"
            />
            <NavItem
              to="/payments"
              icon={<HiOutlineBanknotes className={iconClass} />}
              label="Payments"
            />
            <NavItem
              to="/bookings"
              icon={<HiOutlineCalendar className={iconClass} />}
              label="Bookings"
            />
            <NavItem
              to="/users"
              icon={<HiOutlineUser className={iconClass} />}
              label="Users"
            />
            <NavItem
              to="/reviews"
              icon={<HiOutlineStar className={iconClass} />}
              label="Reviews"
            />
            <NavItem
              to="/art-gallery"
              icon={<HiOutlinePaintBrush className={iconClass} />}
              label="Art Gallery"
            />
            <NavItem to="/hero" icon={<HiPhoto className={iconClass} />} label="Hero" />
            <NavItem
              to="/contacts"
              icon={<HiOutlinePhone className={iconClass} />}
              label="Contacts"
            />
            <NavItem
              to="/custom-orders"
              icon={<HiOutlineClipboardDocument className={iconClass} />}
              label="Custom Orders"
            />
            <NavItem
              to="/coupon"
              icon={<HiOutlineTicket className={iconClass} />}
              label="Coupons"
            />
            <NavItem
              to="/delivery-fees"
              icon={<HiOutlineMapPin className={iconClass} />}
              label="Delivery Fees"
            />
            <NavItem
              to="/pricing-regions"
              icon={<HiOutlineGlobeAlt className={iconClass} />}
              label="Regional Pricing"
            />
            <NavItem
              to="/emails"
              icon={<HiOutlineEnvelope className={iconClass} />}
              label="Email"
            />
            <NavItem
              to="/mobile-app"
              icon={<HiOutlineDevicePhoneMobile className={iconClass} />}
              label="Mobile App"
            />
          </ul>
        </nav>

        {/* Bottom: settings, logout, social */}
        <div className="mt-auto shrink-0 border-t border-white/15 px-2 pb-5 pt-3">
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            <NavItem
              to="/settings"
              icon={<HiOutlineCog6Tooth className={iconClass} />}
              label="Settings"
            />
            <li className="list-none">
              <button
                type="button"
                onClick={handleLogout}
                className="sidebar-nav-link w-full border-0 bg-transparent text-left"
              >
                <HiLogin className={`${iconClass} shrink-0 text-white`} />
                <span className="text-sm sm:text-base">Logout</span>
              </button>
            </li>
          </ul>

          <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-1 px-4 text-xs">
            <a
              href={social?.facebook?.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/70 underline underline-offset-2 hover:text-white"
            >
              Facebook
            </a>
            <a
              href={social?.twitter?.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/70 underline underline-offset-2 hover:text-white"
            >
              Twitter
            </a>
            <a
              href={social?.instagram?.url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/70 underline underline-offset-2 hover:text-white"
            >
              Google
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
