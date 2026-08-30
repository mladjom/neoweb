'use client';

import {
  createContext,
  useActionState,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import AdminFormError from '@/components/admin/AdminFormError';
import AdminFormSuccess from '@/components/admin/AdminFormSuccess';

import type { FormState } from '@/lib/validation/form-state';

const AdminFormStateContext = createContext<FormState | null>(null);

export function useAdminFormState(): FormState {
  const state = useContext(AdminFormStateContext);

  if (!state) {
    throw new Error(
      'useAdminFormState must be used within an AdminForm',
    );
  }

  return state;
}

type AdminFormProps = {
  id?: string;
  action: (
    state: FormState,
    formData: FormData,
  ) => Promise<FormState>;
  initialState: FormState;
  children: ReactNode;
  className?: string;
  successParam?: string;
  successMessage?: string;
  errorSummaryMessage?: string;
};

export default function AdminForm({
  id,
  action,
  initialState,
  children,
  className,
  successParam = 'saved',
  successMessage,
  errorSummaryMessage,
}: AdminFormProps) {
  const [state, formAction] = useActionState(
    action,
    initialState,
  );

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const [showSuccess, setShowSuccess] = useState(
    () => searchParams.get(successParam) === '1',
  );

  useEffect(() => {
    if (searchParams.get(successParam) === '1') {
      router.replace(pathname, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasErrors = Object.keys(state.errors).length > 0;
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hasErrors) {
      setShowSuccess(false);
      summaryRef.current?.scrollIntoView({ block: 'start' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const formError = state.errors.form;

  return (
    <AdminFormStateContext.Provider value={state}>
      <form
        id={id}
        action={formAction}
        className={className}
        noValidate
      >
        {showSuccess && (
          <AdminFormSuccess message={successMessage} />
        )}

        {hasErrors && errorSummaryMessage && (
          <div
            ref={summaryRef}
            className="admin-form__error-summary"
            role="alert"
            tabIndex={-1}
          >
            {errorSummaryMessage}
          </div>
        )}

        {formError && (
          <AdminFormError error={formError} />
        )}

        {children}
      </form>
    </AdminFormStateContext.Provider>
  );
}