import { useLocation } from 'react-router-dom';

function readNotice(state: unknown): string {
  if (!state || typeof state !== 'object' || !('notice' in state)) {
    return '';
  }

  const notice = state.notice;
  return typeof notice === 'string' ? notice : '';
}

export function LoginPage() {
  const notice = readNotice(useLocation().state);

  return (
    <section className="surface mx-auto w-full max-w-md">
      <h1 className="font-heading text-3xl font-semibold">Sign in</h1>
      {notice ? <p className="mt-4 text-sm text-confirmed">{notice}</p> : null}
    </section>
  );
}
