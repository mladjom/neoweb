// lib/auth/require-admin.ts

import { redirect } from 'next/navigation';

import { isAdmin } from '@/lib/auth/authorization';
import { getCurrentUser } from '@/lib/auth/current-user';

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/admin/login');
  }

  if (!isAdmin(user)) {
    redirect('/admin/login?error=forbidden');
  }

  return user;
}