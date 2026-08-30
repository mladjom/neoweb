import { redirect } from 'next/navigation';

import { getUserByEmail, getUserByUsername } from '@/lib/db/users';
import { verifyPasswordTimingSafe } from '@/lib/auth/password';
import { createAuthSession } from '@/lib/auth/session';
import {
  clearAttempts,
  isRateLimited,
  recordFailedAttempt,
} from '@/lib/auth/login-rate-limit';

async function login(formData: FormData) {
  'use server';

  const identifier = String(formData.get('identifier') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!identifier || !password) {
    redirect('/admin/login?error=invalid');
  }

  if (isRateLimited(identifier)) {
    redirect('/admin/login?error=rateLimited');
  }

  const user =
    (await getUserByUsername(identifier)) ??
    (await getUserByEmail(identifier));

  // verifyPasswordTimingSafe always does an argon2 verify, even when
  // `user` is null, so a nonexistent identifier and a real one with
  // the wrong password take the same amount of time to reject.
  const validPassword = await verifyPasswordTimingSafe(
    password,
    user?.password_hash ?? null,
  );

  if (!user || !validPassword) {
    recordFailedAttempt(identifier);
    redirect('/admin/login?error=invalid');
  }

  clearAttempts(identifier);
  await createAuthSession(user.id);

  redirect('/admin');
}


type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};


export default async function LoginPage({
  searchParams,
}: LoginPageProps) {
  const params = await searchParams;
  const hasError = params.error === 'invalid';
  const isRateLimited = params.error === 'rateLimited';

  return (
    <main className="admin-login">
      <div className="admin-login__card">
        <div className="admin-login__header">
          <p className="admin-login__brand">neoweb</p>

          <h1>Sign in</h1>

          <p>
            Access the neoweb administration interface.
          </p>
        </div>

        <form action={login} className="admin-login__form">
          <div className="form-field">
            <label htmlFor="identifier">
              Username or email
            </label>

            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>

          {hasError && (
            <p role="alert" className="form-error">
              Invalid username, email, or password.
            </p>
          )}

          {isRateLimited && (
            <p role="alert" className="form-error">
              Too many attempts. Try again in a few minutes.
            </p>
          )}

          <button type="submit" className="button button--primary">
            Sign in
          </button>
        </form>
      </div>
    </main>
  );
}