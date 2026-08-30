'use client';

import { useAdminFormState } from '@/components/admin/AdminForm';

type AdminSelectOption = {
  value: string;
  label: string;
};

type AdminSelectProps = {
  title: string;
  id: string;
  name: string;
  label: string;
  value?: string;
  options: AdminSelectOption[];
};

export default function AdminSelect({
  title,
  id,
  name,
  label,
  value,
  options,
}: AdminSelectProps) {
  const state = useAdminFormState();
  const hasError = Boolean(state.errors[name]);

  return (
    <section className="admin-form-section">
      <h2>{title}</h2>

      <div className="form-field">
        <label htmlFor={id}>
          {label}
        </label>

        <select
          id={id}
          name={name}
          defaultValue={value}
          className={hasError ? 'input--error' : undefined}
          aria-invalid={hasError}
          aria-describedby={
            hasError ? `${id}-error` : undefined
          }
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}