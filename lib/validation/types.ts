export type FormErrors = Record<string, string>;

export type ValidationResult =
  | {
      valid: true;
      errors: {};
    }
  | {
      valid: false;
      errors: FormErrors;
    };