import { Link, Route, Routes } from 'react-router-dom';
import { LoginPage } from './pages/login-page';
import { RegisterPage } from './pages/register-page';

export function App() {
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
          <nav className="flex flex-wrap gap-4 text-sm">
            <Link className="text-muted" to="/login">
              Sign in
            </Link>
            <Link className="text-muted" to="/register">
              Create account
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </main>
    </div>
  );
}
