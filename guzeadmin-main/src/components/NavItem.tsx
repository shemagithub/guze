import { NavLink } from "react-router-dom";
import { ReactNode } from "react";

type NavItemProps = {
  to: string;
  icon: ReactNode;
  label: string;
  end?: boolean;
};

const NavItem = ({ to, icon, label, end }: NavItemProps) => {
  return (
    <li className="list-none">
      <NavLink
        to={to}
        end={end ?? to === "/"}
        className={({ isActive }) =>
          isActive ? "sidebar-nav-link sidebar-nav-link--active" : "sidebar-nav-link"
        }
      >
        <span className="sidebar-nav-link__icon shrink-0">{icon}</span>
        <span className="text-sm sm:text-base truncate">{label}</span>
      </NavLink>
    </li>
  );
};

export default NavItem;
