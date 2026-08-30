type DesignSectionProps = {
  number: string;
  title: string;
  children: React.ReactNode;
};

export function DesignSection({
  number,
  title,
  children,
}: DesignSectionProps) {
  return (
    <section className="design-section">
      <div className="design-section-label">
        <span>{number}</span>
        <span>{title}</span>
      </div>

      {children}
    </section>
  );
}
