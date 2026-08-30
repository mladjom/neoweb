type AdminMetadataItem = {
  label: string;
  value: string;
};

type AdminMetadataProps = {
  title: string;
  items: AdminMetadataItem[];
};

export default function AdminMetadata({
  title,
  items,
}: AdminMetadataProps) {
  return (
    <section className="admin-form-section">
      <h2>{title}</h2>

      <dl className="admin-metadata">
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}