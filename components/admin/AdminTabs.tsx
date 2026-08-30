import Link from 'next/link';

type AdminTabsLabels = {
  active: string;
  all: string;
  trash: string;
};

type AdminTabsProps = {
  basePath: string;
  current: string;
  ariaLabel: string;
  labels: AdminTabsLabels;
  /**
   * The `filter` query value for the trash tab. Defaults to
   * 'trash' — Media predates this component and already shipped
   * with 'deleted' as its query value, so it stays configurable
   * rather than forcing a URL-breaking rename.
   */
  trashValue?: string;
};

export default function AdminTabs({
  basePath,
  current,
  ariaLabel,
  labels,
  trashValue = 'trash',
}: AdminTabsProps) {
  const items = [
    { value: 'active', label: labels.active },
    { value: 'all', label: labels.all },
    { value: trashValue, label: labels.trash },
  ];

  return (
    <nav className="admin-tabs" aria-label={ariaLabel}>
      {items.map((item) => {
        const isActive = current === item.value;

        return (
          <Link
            key={item.value}
            href={`${basePath}?filter=${item.value}`}
            className={
              isActive
                ? 'admin-tabs__item admin-tabs__item--active'
                : 'admin-tabs__item'
            }
            aria-current={isActive ? 'page' : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
