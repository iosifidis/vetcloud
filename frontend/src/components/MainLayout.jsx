import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import { notificationsAPI, searchAPI } from '../api';
import { useDebounce } from '../hooks/useDebounce';
import { ThemeToggle } from './ui';

const SIDEBAR_STORAGE_KEY = 'vetcloud_sidebar_collapsed';

const getInitialCollapsed = () => {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
  if (saved !== null) {
    return saved === 'true';
  }
  return window.innerWidth < 1024;
};

const NavIcon = ({ name, className = 'w-5 h-5 shrink-0' }) => {
  switch (name) {
    case 'dashboard':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 11a1 1 0 011-1h4a1 1 0 011 1v8a1 1 0 01-1 1h-4a1 1 0 01-1-1v-8z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    case 'clients':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case 'patients':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      );
    case 'vaccinations':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      );
    case 'inventory':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      );
    case 'financials':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
        </svg>
      );
    case 'users':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      );
    case 'settings':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case 'profile':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      );
    case 'logout':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      );
    case 'menu':
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
    default:
      return null;
  }
};

const MainLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const { settings, isModuleEnabled } = useTenant();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(getInitialCollapsed);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifContainerRef = useRef(null);

  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef(null);
  const debouncedQuery = useDebounce(globalQuery, 250);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'ROLE_ADMIN';

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
  }, [isCollapsed]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      return;
    }
    let mounted = true;
    searchAPI
      .global(debouncedQuery.trim())
      .then((res) => {
        if (mounted) {
          setSearchResults(res.data);
          setIsSearchOpen(true);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchOpen(false);
      }
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let mounted = true;
    if (typeof notificationsAPI?.list !== 'function') return;
    notificationsAPI
      .list()
      .then((res) => {
        if (!mounted || !res?.data) return;
        setNotifications(Array.isArray(res.data.notifications) ? res.data.notifications : []);
        setUnreadCount(Number(res.data.unreadCount || 0));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead && typeof notificationsAPI?.markRead === 'function') {
      try {
        await notificationsAPI.markRead(notif.id);
        setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // ignore
      }
    }
    setIsNotifOpen(false);
    if (notif.linkUrl) {
      navigate(notif.linkUrl);
    }
  };

  const handleMarkAllRead = async () => {
    if (typeof notificationsAPI?.markAllRead !== 'function') return;
    try {
      await notificationsAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const primaryItems = [
    { to: '/', label: 'Πίνακας Ελέγχου', mobileLabel: 'Αρχική', icon: 'dashboard', enabled: true },
    { to: '/appointments', label: 'Ημερολόγιο', mobileLabel: 'Ημερολόγιο', icon: 'calendar', enabled: isModuleEnabled('appointments') },
    { to: '/clients', label: 'Πελάτες', mobileLabel: 'Πελάτες', icon: 'clients', enabled: isModuleEnabled('clients') },
    { to: '/patients', label: 'Ασθενείς', mobileLabel: 'Ασθενείς', icon: 'patients', enabled: isModuleEnabled('patients') },
    { to: '/vaccinations', label: 'Εμβολιασμοί', icon: 'vaccinations', enabled: true },
    { to: '/inventory', label: 'Αποθήκη', icon: 'inventory', enabled: true },
    { to: '/financials', label: 'Οικονομικά', icon: 'financials', enabled: true },
  ].filter((item) => item.enabled);

  const adminItems = isAdmin
    ? [
        ...(isModuleEnabled('users')
          ? [{ to: '/users', label: 'Διαχείριση Χρηστών', icon: 'users' }]
          : []),
        { to: '/settings/tenant', label: 'Ρυθμίσεις', icon: 'settings' },
      ]
    : [];

  const mobileTabItems = primaryItems.filter((item) =>
    ['/', '/appointments', '/patients', '/clients'].includes(item.to)
  );

  const userInitials = `${(user?.firstName?.[0] || user?.username?.[0] || 'U').toUpperCase()}${(user?.lastName?.[0] || '').toUpperCase()}`;

  const navLinkClass = (isActive) =>
    `flex items-center gap-3 min-h-[48px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
      isCollapsed ? 'justify-center px-0' : ''
    } ${
      isActive
        ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950 shadow-sm'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop & Tablet Collapsible Sidebar */}
      <aside
        aria-label="Κύρια πλοήγηση"
        className={`hidden md:flex flex-col fixed top-0 left-0 h-full z-30 bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-700 transition-all duration-200 ${
          isCollapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {/* Brand */}
        <div className={`h-16 flex items-center border-b border-slate-200 dark:border-slate-700 px-4 ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="h-8 w-8 rounded-lg object-contain shrink-0" />
          ) : (
            <div className="h-9 w-9 rounded-xl bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-slate-950 flex items-center justify-center font-bold text-sm shrink-0">
              VC
            </div>
          )}
          {!isCollapsed && (
            <div className="min-w-0">
              <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {settings?.clinicName || 'VetCloud'}
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Κτηνιατρική Διαχείριση
              </span>
            </div>
          )}
        </div>

        {/* Links */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {primaryItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={isCollapsed ? item.label : undefined}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              <NavIcon name={item.icon} />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}

          {adminItems.length > 0 && (
            <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
              {!isCollapsed && (
                <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Διαχείριση
                </p>
              )}
              {adminItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={isCollapsed ? item.label : undefined}
                  className={({ isActive }) => navLinkClass(isActive)}
                >
                  <NavIcon name={item.icon} />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          )}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
          <NavLink
            to="/profile"
            title={isCollapsed ? 'Προφίλ' : undefined}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            <NavIcon name="profile" />
            {!isCollapsed && <span className="truncate">Προφίλ</span>}
          </NavLink>

          <button
            type="button"
            onClick={logout}
            title={isCollapsed ? 'Αποσύνδεση' : undefined}
            className={`w-full flex items-center gap-3 min-h-[48px] px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition-colors ${
              isCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            <NavIcon name="logout" />
            {!isCollapsed && <span>Αποσύνδεση</span>}
          </button>
        </div>
      </aside>

      {/* Content Wrapper */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          isCollapsed ? 'md:ml-[72px]' : 'md:ml-[248px]'
        }`}
      >
        {/* Sticky Top Header (h-16) */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#111827]/95 backdrop-blur border-b border-slate-200 dark:border-slate-700 px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Tablet/Desktop Sidebar Collapse Toggle */}
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? 'Ανάπτυξη πλευρικού μενού' : 'Σύμπτυξη πλευρικού μενού'}
              className="hidden md:inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#14B8A6]"
            >
              <NavIcon name="menu" />
            </button>

            {/* Mobile Clinic Brand */}
            <div className="flex items-center gap-2.5 md:hidden min-w-0">
              {settings?.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="h-7 w-7 rounded-lg object-contain shrink-0" />
              ) : (
                <div className="h-8 w-8 rounded-xl bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-slate-950 flex items-center justify-center font-bold text-xs shrink-0">
                  VC
                </div>
              )}
              <span className="font-bold text-base text-slate-900 dark:text-white truncate">
                {settings?.clinicName || 'VetCloud'}
              </span>
            </div>
          </div>

          <div className="flex-1 max-w-md hidden sm:block relative" ref={searchContainerRef}>
            <input
              type="search"
              aria-label="Καθολική αναζήτηση"
              placeholder="Αναζήτηση πελάτη, ΑΦΜ, τηλεφώνου ή Microchip..."
              value={globalQuery}
              onChange={(e) => {
                const val = e.target.value;
                setGlobalQuery(val);
                if (!val.trim()) {
                  setSearchResults(null);
                  setIsSearchOpen(false);
                }
              }}
              onFocus={() => {
                if (searchResults) setIsSearchOpen(true);
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 dark:focus:ring-[#14B8A6]/30"
            />
            {isSearchOpen && searchResults && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-40 max-h-80 overflow-y-auto p-2 space-y-2">
                {searchResults.patients?.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Ασθενείς
                    </div>
                    {searchResults.patients.map((p) => (
                      <Link
                        key={`p-${p.id}`}
                        to={`/patients/${p.id}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {p.microchipNumber || p.passportNumber || p.ownerName}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {searchResults.clients?.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Πελάτες
                    </div>
                    {searchResults.clients.map((c) => (
                      <Link
                        key={`c-${c.id}`}
                        to="/clients"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {c.firstName} {c.lastName}
                        </span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {c.phone || c.afm || c.email}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {!searchResults.patients?.length && !searchResults.clients?.length && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
                    Δεν βρέθηκαν αποτελέσματα.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <div className="relative" ref={notifContainerRef}>
              <button
                type="button"
                aria-label="Ειδοποιήσεις"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                className="relative inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#14B8A6]"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span
                    data-testid="notif-badge"
                    className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#EF4444] text-white text-[11px] font-bold font-mono tabular-nums flex items-center justify-center"
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div
                  role="region"
                  aria-label="Πίνακας ειδοποιήσεων"
                  className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-40 overflow-hidden"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      Ειδοποιήσεις
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline"
                      >
                        Σήμανση όλων ως αναγνωσμένων
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                        Δεν υπάρχουν ειδοποιήσεις.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                            !n.isRead ? 'bg-teal-50/40 dark:bg-teal-950/20' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {n.title}
                            </span>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-[#0F766E] dark:bg-[#14B8A6] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                            {n.body}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />
            <Link
              to="/profile"
              aria-label="Προφίλ χρήστη"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-sm transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-slate-950 flex items-center justify-center text-xs font-bold">
                {userInitials}
              </span>
            </Link>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6 w-full overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (64px) */}
      <nav
        aria-label="Κάτω γραμμή πλοήγησης"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-700 px-1 flex items-center justify-around"
      >
        {mobileTabItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-h-[48px] min-w-[56px] px-2 rounded-xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#0F766E] dark:text-[#14B8A6]'
                  : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <NavIcon name={item.icon} className="w-5 h-5 mb-0.5" />
            <span className="truncate">{item.mobileLabel || item.label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setIsMobileDrawerOpen(true)}
          aria-label="Άνοιγμα μενού"
          className="flex flex-col items-center justify-center min-h-[48px] min-w-[56px] px-2 rounded-xl text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <NavIcon name="menu" className="w-5 h-5 mb-0.5" />
          <span>Μενού</span>
        </button>
      </nav>

      {/* Mobile Secondary Menu Drawer */}
      {isMobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Δευτερεύον μενού"
          className="md:hidden fixed inset-0 z-50 flex items-end bg-slate-950/50 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsMobileDrawerOpen(false);
          }}
        >
          <div className="w-full bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-700 rounded-t-2xl max-h-[85vh] flex flex-col p-4 pb-6 space-y-2 shadow-xl">
            <div className="flex justify-center pb-1" aria-hidden="true">
              <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
            </div>

            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-base text-slate-900 dark:text-white">Μενού</span>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label="Κλείσιμο μενού"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-1.5 overflow-y-auto">
              <NavLink
                to="/vaccinations"
                onClick={() => setIsMobileDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[48px] px-4 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <NavIcon name="vaccinations" />
                <span>Εμβολιασμοί</span>
              </NavLink>

              <NavLink
                to="/inventory"
                onClick={() => setIsMobileDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[48px] px-4 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <NavIcon name="inventory" />
                <span>Αποθήκη</span>
              </NavLink>

              <NavLink
                to="/financials"
                onClick={() => setIsMobileDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[48px] px-4 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <NavIcon name="financials" />
                <span>Οικονομικά</span>
              </NavLink>

              <NavLink
                to="/profile"
                onClick={() => setIsMobileDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[48px] px-4 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <NavIcon name="profile" />
                <span>Προφίλ</span>
              </NavLink>

              {adminItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 min-h-[48px] px-4 rounded-xl text-sm font-semibold ${
                      isActive
                        ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-slate-950'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="flex-1 max-w-md hidden sm:block relative" ref={searchContainerRef}>
            <input
              type="search"
              aria-label="Καθολική αναζήτηση"
              placeholder="Αναζήτηση πελάτη, ΑΦΜ, τηλεφώνου ή Microchip..."
              value={globalQuery}
              onChange={(e) => {
                const val = e.target.value;
                setGlobalQuery(val);
                if (!val.trim()) {
                  setSearchResults(null);
                  setIsSearchOpen(false);
                }
              }}
              onFocus={() => {
                if (searchResults) setIsSearchOpen(true);
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 dark:focus:ring-[#14B8A6]/30"
            />
            {isSearchOpen && searchResults && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-40 max-h-80 overflow-y-auto p-2 space-y-2">
                {searchResults.patients?.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Ασθενείς
                    </div>
                    {searchResults.patients.map((p) => (
                      <Link
                        key={`p-${p.id}`}
                        to={`/patients/${p.id}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {p.microchipNumber || p.passportNumber || p.ownerName}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {searchResults.clients?.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Πελάτες
                    </div>
                    {searchResults.clients.map((c) => (
                      <Link
                        key={`c-${c.id}`}
                        to="/clients"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {c.firstName} {c.lastName}
                        </span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {c.phone || c.afm || c.email}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {!searchResults.patients?.length && !searchResults.clients?.length && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
                    Δεν βρέθηκαν αποτελέσματα.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
                <ThemeToggle />
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Θέμα</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsMobileDrawerOpen(false);
                  logout();
                }}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <NavIcon name="logout" />
                <span>Αποσύνδεση</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MainLayout;
