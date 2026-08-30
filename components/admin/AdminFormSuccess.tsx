type AdminFormSuccessProps = {
  id?: string;
  message?: string;
};

export default function AdminFormSuccess({
  id,
  message,
}: AdminFormSuccessProps) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      role="status"
      className="form-success"
    >
      {message}
    </p>
  );
}