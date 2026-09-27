import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  IoHome,
  IoHomeOutline,
  IoSettings,
  IoSettingsOutline,
  IoColorPalette,
  IoColorPaletteOutline,
  IoMail,
  IoMailOutline,
  IoPersonOutline,
} from 'react-icons/io5';
import { MdStorefront, MdOutlineStorefront } from 'react-icons/md';
import { BACKEND_ORIGIN } from '~config/api';

const CREAM = '#FEF7DD';
const NAVY = '#2c2c6c';
const PEACH = '#F5E6E0';

const TAB_ITEMS = [
  {
    name: 'Home',
    path: '/',
    ActiveIcon: IoHome,
    InactiveIcon: IoHomeOutline,
  },
  {
    name: 'Services',
    path: '/services',
    ActiveIcon: IoSettings,
    InactiveIcon: IoSettingsOutline,
  },
  {
    name: 'Art Gallery',
    path: '/artgallery',
    ActiveIcon: IoColorPalette,
    InactiveIcon: IoColorPaletteOutline,
  },
  {
    name: 'Store',
    path: '/store',
    ActiveIcon: MdStorefront,
    InactiveIcon: MdOutlineStorefront,
  },
  {
    name: 'Contact',
    path: '/contact',
    ActiveIcon: IoMail,
    InactiveIcon: IoMailOutline,
  },
];

function isTabActive(pathname, path) {
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * Floating pill bottom nav — matches Guze mobile app BottomNav.
 */
export default function MobileBottomNav({
  isAuthenticated = false,
  user = null,
  onProfileClick,
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const avatarUrl = useMemo(() => {
    if (!user?.profile_image) return null;
    return `${BACKEND_ORIGIN}/profileImage/${user.profile_image}`;
  }, [user?.profile_image]);

  const go = (path) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProfile = () => {
    if (typeof onProfileClick === 'function') {
      onProfileClick();
      return;
    }
    go(isAuthenticated ? '/profile' : '/login');
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-[9999] xl:hidden"
      style={{
        backgroundColor: CREAM,
        paddingTop: 4,
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
        transform: 'translateZ(0)',
        WebkitTransform: 'translateZ(0)',
        willChange: 'transform',
        pointerEvents: 'auto',
      }}
      aria-label="Mobile navigation"
    >
      <div
        className="flex items-center min-h-[60px] px-1.5 py-1.5 rounded-full bg-white"
        style={{
          border: '1px solid rgba(44, 44, 108, 0.08)',
          boxShadow: '0 6px 14px rgba(44, 44, 108, 0.10)',
        }}
      >
        {TAB_ITEMS.map((tab) => {
          const active = isTabActive(location.pathname, tab.path);
          const Icon = active ? tab.ActiveIcon : tab.InactiveIcon;

          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => go(tab.path)}
              aria-label={tab.name}
              aria-current={active ? 'page' : undefined}
              className="flex items-center justify-center min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-[#2c2c6c]/40 rounded-full"
              style={{
                flexGrow: active ? 1.85 : 1,
                flexShrink: active ? 0 : 1,
                flexBasis: 0,
                minWidth: active ? 96 : 36,
                transition: 'flex-grow 220ms ease, min-width 220ms ease',
              }}
            >
              <span
                className="inline-flex items-center justify-center gap-1.5 rounded-full"
                style={{
                  alignSelf: active ? 'stretch' : 'center',
                  width: active ? '100%' : 'auto',
                  maxWidth: '100%',
                  padding: active ? '10px 12px' : '10px 8px',
                  backgroundColor: active ? NAVY : 'transparent',
                  transition: 'background-color 220ms ease, padding 220ms ease',
                }}
              >
                <Icon
                  size={active ? 18 : 22}
                  color={active ? '#FFFFFF' : NAVY}
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                />
                {active ? (
                  <span
                    className="truncate text-white font-bold tracking-wide"
                    style={{ fontSize: 12, letterSpacing: '0.1px' }}
                  >
                    {tab.name}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleProfile}
          aria-label={isAuthenticated ? 'Open profile' : 'Login'}
          className="flex items-center justify-center w-10 py-1 shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[#2c2c6c]/40 rounded-full"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="w-8 h-8 rounded-full object-cover"
              style={{ border: `2px solid ${PEACH}` }}
            />
          ) : (
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center"
              style={{
                backgroundColor: PEACH,
                border: '1px solid rgba(44, 44, 108, 0.12)',
              }}
            >
              <IoPersonOutline size={16} color={NAVY} aria-hidden="true" />
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
