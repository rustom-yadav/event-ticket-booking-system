import type { ReactNode } from 'react';
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import { setUnauthorizedHandler } from './api';
import { BookingsPage } from './pages/bookings-page';
import { EditEventPage } from './pages/edit-event-page';
import { EventsPage } from './pages/events-page';
import { HomePage } from './pages/home-page';
import { LoginPage } from './pages/login-page';
import { NewEventPage } from './pages/new-event-page';
import { RegisterPage } from './pages/register-page';
import { clearToken, readSession } from './session';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return isActive
    ? 'font-medium text-ink transition-colors'
    : 'text-muted transition-colors hover:text-ink';
}

function PrivatePage({ children }: { children: ReactNode }) {
  if (!readSession()) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AdminPage({ children }: { children: ReactNode }) {
  const session = readSession();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (session.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}

export function App() {
  const navigate = useNavigate();
  setUnauthorizedHandler(() => {
    clearToken();
    navigate('/login', { replace: true });
  });
  const session = readSession();

  function logOut() {
    clearToken();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-page font-sans text-ink">
      <header aria-labelledby="site-title" className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <p
            id="site-title"
            className="font-heading text-2xl font-semibold tracking-tight"
          >
            <Link
              className="text-ink transition-colors hover:text-primary"
              to={session ? '/' : '/login'}
            >
              Event tickets
            </Link>
          </p>
          <nav className="flex flex-wrap items-center gap-4 text-sm">
            {session ? (
              <>
                {session.role === 'admin' ? (
                  <Link
                    className="rounded-md bg-primary px-3 py-1.5 font-semibold text-[#1a1408] transition-opacity hover:opacity-90"
                    to="/admin/events/new"
                  >
                    Create new event
                  </Link>
                ) : null}
                <NavLink className={navLinkClass} end to="/">
                  Home
                </NavLink>
                <NavLink className={navLinkClass} to="/events">
                  Events
                </NavLink>
                <NavLink className={navLinkClass} to="/bookings">
                  My bookings
                </NavLink>
                <button
                  className="cursor-pointer bg-transparent p-0 text-muted transition-colors hover:text-ink"
                  type="button"
                  onClick={logOut}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink className={navLinkClass} to="/login">
                  Sign in
                </NavLink>
                <NavLink className={navLinkClass} to="/register">
                  Create account
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <PrivatePage>
                <HomePage />
              </PrivatePage>
            }
          />
          <Route
            path="/events"
            element={
              <PrivatePage>
                <EventsPage />
              </PrivatePage>
            }
          />
          <Route
            path="/bookings"
            element={
              <PrivatePage>
                <BookingsPage />
              </PrivatePage>
            }
          />
          <Route
            path="/admin/events/:id/edit"
            element={
              <AdminPage>
                <EditEventPage />
              </AdminPage>
            }
          />
          <Route
            path="/admin/events/new"
            element={
              <AdminPage>
                <NewEventPage />
              </AdminPage>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
