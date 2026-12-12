import type { ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { setUnauthorizedHandler } from './api';
import { BookingsPage } from './pages/bookings-page';
import { EditEventPage } from './pages/edit-event-page';
import { EventsPage } from './pages/events-page';
import { LoginPage } from './pages/login-page';
import { NewEventPage } from './pages/new-event-page';
import { RegisterPage } from './pages/register-page';
import { clearToken, readSession } from './session';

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
            Event tickets
          </p>
          <nav className="flex flex-wrap items-center gap-4 text-sm">
            {session ? (
              <>
                <Link className="text-muted" to="/">
                  Events
                </Link>
                <Link className="text-muted" to="/bookings">
                  My bookings
                </Link>
                {session.role === 'admin' ? (
                  <Link className="text-muted" to="/admin/events/new">
                    New event
                  </Link>
                ) : null}
                <button
                  className="bg-transparent p-0 text-muted"
                  type="button"
                  onClick={logOut}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link className="text-muted" to="/login">
                  Sign in
                </Link>
                <Link className="text-muted" to="/register">
                  Create account
                </Link>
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
