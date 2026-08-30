export type FormState = {
  errors: Record<string, string>;
  message?: string;
};

export const initialFormState: FormState = {
  errors: {},
};