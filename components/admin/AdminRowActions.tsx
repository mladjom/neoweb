import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton';

type LinkRowAction = {
  type: 'link';
  href: string;
  label: string;
  Icon: LucideIcon;
};

type SubmitRowAction = {
  type: 'submit';
  action: () => Promise<void>;
  label: string;
  Icon: LucideIcon;
  confirmMessage?: string;
};

export type AdminRowAction = LinkRowAction | SubmitRowAction;

type AdminRowActionsProps = {
  actions: AdminRowAction[];
};

/**
 * Icon-button row actions for a table listing's Actions cell —
 * extracted from the Projects listing (the first model to need
 * edit/soft-delete/restore/hard-delete) so every table-based
 * listing renders the same shape instead of re-implementing it.
 * Media's actions live in a card footer with text-labeled
 * buttons instead — a different enough container that it isn't
 * a fit for this component.
 */
export default function AdminRowActions({ actions }: AdminRowActionsProps) {
  return (
    <div className="admin-page__row-actions">
      {actions.map((action, index) => {
        if (action.type === 'link') {
          return (
            <Link
              key={index}
              href={action.href}
              className="btn-icon"
              aria-label={action.label}
              title={action.label}
            >
              <action.Icon size={16} aria-hidden="true" />
            </Link>
          );
        }

        return (
          <form key={index} action={action.action}>
            {action.confirmMessage ? (
              <ConfirmSubmitButton
                confirmMessage={action.confirmMessage}
                ariaLabel={action.label}
                title={action.label}
                className="btn-icon"
              >
                <action.Icon size={16} aria-hidden="true" />
              </ConfirmSubmitButton>
            ) : (
              <button
                type="submit"
                className="btn-icon"
                aria-label={action.label}
                title={action.label}
              >
                <action.Icon size={16} aria-hidden="true" />
              </button>
            )}
          </form>
        );
      })}
    </div>
  );
}
