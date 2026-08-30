'use client';

import { useAdminFormState } from '@/components/admin/AdminForm';

type AdminFieldErrorProps = {
  field: string;
  messages: Record<string, string>;
};

export default function AdminFieldError({
  field,
  messages,
}: AdminFieldErrorProps) {
  const state = useAdminFormState();
  const errorCode = state.errors[field];

  if (!errorCode) {
    return null;
  }

  return (
    <p
      id={`${field}-error`}
        role="alert"
      className="field-error"
    >
      {messages[errorCode] ?? errorCode}
    </p>
  );
}