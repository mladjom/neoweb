'use client';

type ConfirmSubmitButtonProps = {
  confirmMessage: string;
  ariaLabel?: string;
  title?: string;
  className?: string;
  children: React.ReactNode;
};

export default function ConfirmSubmitButton({
  confirmMessage,
  ariaLabel,
  title,
  className,
  children,
}: ConfirmSubmitButtonProps) {
  return (
    <button
      type="submit"
      className={className}
      aria-label={ariaLabel}
      title={title}
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </button>
  );
}