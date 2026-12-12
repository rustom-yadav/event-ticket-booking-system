import { Route, Routes } from 'react-router-dom';
import { LoginPage } from './pages/login-page';

export function App() {
  return (
    <div className="min-h-screen bg-page font-sans text-ink">
      <header aria-labelledby="site-title" className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4">
          <p
            id="site-title"
            className="font-heading text-2xl font-semibold tracking-tight"
          >
            Event tickets
          </p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </main>
    </div>
  );
}
