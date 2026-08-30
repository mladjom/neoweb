type AdminFormErrorProps = {
  error?: string;
  id?: string;
};

export default function AdminFormError({
  error,
  id,
}: AdminFormErrorProps) {
  if (!error) {
    return null;
  }

  return (
    <p
      id={id}
      role="alert"
      className="form-error"
    >
      {error}
    </p>
  );
}