export function getFormIds(
  formData: FormData,
  name: string,
): string[] {
  return formData
    .getAll(name)
    .map(String)
    .filter(Boolean);
}