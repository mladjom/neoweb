import type {
  FormErrors,
  ValidationResult,
} from './types';

export { required } from './required';
export { oneOf } from './rules';

export type {
  FormErrors,
  ValidationResult,
} from './types';

export function validate(
  rules: Record<
    string,
    string | null
  >,
): ValidationResult {
  const errors: FormErrors = {};

  for (const [field, error] of Object.entries(
    rules,
  )) {
    if (error) {
      errors[field] = error;
    }
  }

  if (Object.keys(errors).length === 0) {
    return {
      valid: true,
      errors: {},
    };
  }

  return {
    valid: false,
    errors,
  };
}