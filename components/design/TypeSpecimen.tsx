type TypeSpecimenProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
};

export function TypeSpecimen({
  label,
  children,
  className = '',
}: TypeSpecimenProps) {
  return (
    <div className={`type-specimen ${className}`}>
      <div className="specimen-label">{label}</div>
      {children}
    </div>
  );
}
