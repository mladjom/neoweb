import type { UserRow } from '@/lib/db/types';

export function isAdmin(user: UserRow): boolean {
  return user.role === 'admin';
}


export function isAuthor(user: UserRow): boolean {
  return user.role === 'author';
}


export function requireAdmin(user: UserRow): void {
  if (!isAdmin(user)) {
    throw new Error('Admin access required');
  }
}


export function canEditOwnContent(
  user: UserRow,
  authorId: string,
): boolean {
  return isAdmin(user) || user.id === authorId;
}