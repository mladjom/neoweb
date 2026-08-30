'use client';

import { useEffect, useRef, useState } from 'react';
import { UserRound, LogOut } from 'lucide-react';

import type { UserRow } from '@/lib/db/types';
import { logoutAction } from '@/lib/auth/actions';

type AdminUserMenuProps = {
  user: UserRow;
  logoutLabel: string;
};

export default function AdminUserMenu({
  user,
  logoutLabel,
}: AdminUserMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () =>
      document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  return (
    <div className="admin-user-menu" ref={rootRef}>
      <button
        type="button"
        className="admin-user-menu__trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <UserRound size={14} aria-hidden="true" />
        <span className="admin-user-menu__name">{user.display_name}</span>
      </button>

      {open && (
        <div className="admin-user-menu__popover" role="menu">
          <p className="admin-user-menu__popover-name">
            {user.display_name}
          </p>

          <form action={logoutAction}>
            <button
              type="submit"
              className="admin-user-menu__logout"
              role="menuitem"
            >
              <LogOut size={14} aria-hidden="true" />
              {logoutLabel}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
