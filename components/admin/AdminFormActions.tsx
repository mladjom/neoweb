'use client';

import Link from 'next/link';
import { useFormStatus } from 'react-dom';

type AdminFormActionsProps = {
  cancelHref: string;
  cancelLabel: string;
  submitLabel: string;
  savingLabel?: string;
};

export default function AdminFormActions({
  cancelHref,
  cancelLabel,
  submitLabel,
  savingLabel = 'Saving…',
}: AdminFormActionsProps) {
  const { pending } = useFormStatus();

  return (
    <div className="admin-form__actions">
      <Link
        href={cancelHref}
        className="button button--secondary"
        aria-disabled={pending}
      >
        {cancelLabel}
      </Link>

      <button
        type="submit"
        className="button button--primary"
        disabled={pending}
      >
        {pending ? savingLabel : submitLabel}
      </button>
    </div>
  );
}