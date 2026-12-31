import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, Plus, Settings, Sprout, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { notificationsApi } from '../services/api';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    const fetchUnread = () => {
      notificationsApi
        .list(1, 5)
        .then((res) => {
          if (!cancelled) setUnreadCount(res.data.unreadCount);
        })
        .catch(() => { });
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkStyle = ({ isActive }: { isActive: boolean }) => ({
    fontSize: '0.875rem',
    fontWeight: isActive ? 600 : 500,
    color: isActive ? 'var(--color-deep-forest)' : 'var(--color-text-secondary)',
    borderBottom: isActive ? '2px solid var(--color-forest-sage)' : '2px solid transparent',
    padding: '6px 0',
    whiteSpace: 'nowrap' as const,
    transition: 'color 160ms ease, border-color 160ms ease',
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          height: '68px',
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: scrolled
            ? 'rgba(255, 255, 255, 0.96)'
            : 'rgba(250, 249, 244, 0.94)',
          backdropFilter: 'blur(8px)',
          boxShadow: scrolled ? 'var(--shadow-xs)' : 'none',
          transition: 'background-color 200ms ease, box-shadow 200ms ease',
        }}
      >
        <div
          className="container"
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontFamily: 'var(--font-heading)',
                fontWeight: 700,
                fontSize: '1.25rem',
                color: 'var(--color-deep-forest)',
                letterSpacing: '-0.02em',
              }}
            >
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--color-pale-sage)',
                  border: '1px solid var(--color-light-sage)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-deep-forest)',
                }}
              >
                <Sprout size={18} />
              </span>
              GrowMate
            </Link>

            <nav className="desktop-nav" aria-label="Main navigation">
              <NavLink to="/" end style={navLinkStyle}>
                Home
              </NavLink>
              <NavLink to="/explore" style={navLinkStyle}>
                Explore Projects
              </NavLink>
              <NavLink to="/collaborators" style={navLinkStyle}>
                Find Collaborators
              </NavLink>
              {user && (
                <>
                  <NavLink to="/my-projects" style={navLinkStyle}>
                    My Projects
                  </NavLink>
                  <NavLink to="/invitations" style={navLinkStyle}>
                    Invitations
                  </NavLink>
                  {user.role === 'admin' && (
                    <NavLink to="/admin/users" style={navLinkStyle}>
                      User Management
                    </NavLink>
                  )}
                </>
              )}
              <NavLink to="/showcase" style={navLinkStyle}>
                Showcase
              </NavLink>
            </nav>
          </div>

          <div className="desktop-actions">
            {user ? (
              <>
                <Link to="/projects/new" className="btn btn-primary btn-sm">
                  <Plus size={15} />
                  Start Project
                </Link>
                <Link to="/dashboard" className="btn btn-ghost btn-sm">
                  Dashboard
                </Link>
                <Link
                  to="/notifications"
                  className="btn btn-ghost btn-sm"
                  aria-label="Notifications"
                  style={{ position: 'relative', padding: '0 8px' }}
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '2px',
                        right: '2px',
                        minWidth: '16px',
                        height: '16px',
                        borderRadius: '9999px',
                        backgroundColor: 'var(--color-forest-sage)',
                        color: 'var(--color-white)',
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '0 4px',
                      }}
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link to="/profile" className="btn btn-secondary btn-sm">
                  {user.name}
                </Link>
                <Link
                  to="/settings"
                  className="btn btn-ghost btn-sm"
                  aria-label="Settings"
                  style={{ padding: '0 8px' }}
                >
                  <Settings size={17} />
                </Link>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileOpen && (
          <div
            style={{
              backgroundColor: 'var(--color-white)',
              borderBottom: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-md)',
              padding: '16px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <Link to="/" onClick={() => setMobileOpen(false)}>Home</Link>
            <Link to="/explore" onClick={() => setMobileOpen(false)}>Explore Projects</Link>
            <Link to="/collaborators" onClick={() => setMobileOpen(false)}>Find Collaborators</Link>
            <Link to="/showcase" onClick={() => setMobileOpen(false)}>Showcase</Link>
            {user ? (
              <>
                <Link to="/my-projects" onClick={() => setMobileOpen(false)}>My Projects</Link>
                <Link to="/invitations" onClick={() => setMobileOpen(false)}>Invitations</Link>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                <Link to="/notifications" onClick={() => setMobileOpen(false)}>
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                </Link>
                <Link to="/projects/new" onClick={() => setMobileOpen(false)}>Start Project</Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)}>Profile ({user.name})</Link>
                <Link to="/settings" onClick={() => setMobileOpen(false)}>Settings</Link>
                {user.role === 'admin' && (
                  <Link to="/admin/users" onClick={() => setMobileOpen(false)}>User Management</Link>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <div style={{ display: 'flex', gap: '8px', paddingTop: '4px' }}>
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                  Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <style>{`
        .desktop-nav { display: none; gap: 18px; align-items: center; }
        .desktop-actions { display: none; gap: 6px; align-items: center; }
        .mobile-menu-btn { display: inline-flex; }
        @media (min-width: 1024px) {
          .desktop-nav { display: flex; }
          .desktop-actions { display: flex; }
          .mobile-menu-btn { display: none; }
        }
      `}</style>

      <main
        className={isHome ? 'page-enter' : 'container page-enter'}
        style={{
          flex: 1,
          paddingTop: isHome ? 0 : '32px',
          paddingBottom: isHome ? 0 : '56px',
        }}
      >
        {children}
      </main>

      <footer
        style={{
          backgroundColor: 'var(--color-deep-forest)',
          color: 'var(--color-ivory)',
          padding: '48px 0 32px',
          marginTop: isHome ? 0 : '24px',
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '32px',
              marginBottom: '36px',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 700,
                  fontSize: '1.2rem',
                  color: 'var(--color-white)',
                  marginBottom: '10px',
                }}
              >
                <Sprout size={18} style={{ color: 'var(--color-pale-sage)' }} />
                GrowMate
              </div>
              <p style={{ color: 'var(--color-pale-sage)', fontSize: '0.875rem', marginBottom: 0 }}>
                Find collaborators. Turn ideas into real projects.
              </p>
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-white)', marginBottom: '12px' }}>
                Platform
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
                <Link to="/explore" style={{ color: 'var(--color-pale-sage)' }}>Explore Projects</Link>
                <Link to="/collaborators" style={{ color: 'var(--color-pale-sage)' }}>Find Collaborators</Link>
                <Link to="/showcase" style={{ color: 'var(--color-pale-sage)' }}>Completed Showcase</Link>
                <Link to="/projects/new" style={{ color: 'var(--color-pale-sage)' }}>Start a Project</Link>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-white)', marginBottom: '12px' }}>
                Company & Legal
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
                <Link to="/about" style={{ color: 'var(--color-pale-sage)' }}>About</Link>
                <Link to="/contact" style={{ color: 'var(--color-pale-sage)' }}>Contact</Link>
                <Link to="/privacy" style={{ color: 'var(--color-pale-sage)' }}>Privacy Policy</Link>
                <Link to="/terms" style={{ color: 'var(--color-pale-sage)' }}>Terms</Link>
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid rgba(229, 235, 221, 0.2)',
              paddingTop: '20px',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              fontSize: '0.8125rem',
              color: 'var(--color-light-sage)',
            }}
          >
            <span>© {new Date().getFullYear()} GrowMate. Collaborative project-building platform.</span>
            <span>Discover · Team Up · Build · Showcase</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
