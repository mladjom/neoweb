import Link from 'next/link';

type AdminPageHeaderParent = {
  label: string;
  href: string;
};

type AdminPageHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  parent?: AdminPageHeaderParent;
};

export default async function AdminPageHeader({
  title,
  description,
  action,
  parent,
}: AdminPageHeaderProps) {
  return (
    <header className="admin-page__header">

      <div className="admin-page__heading">
        <div>
          <h1>
            {parent && (
              <>
                <Link href={parent.href} className="admin-page__title-parent">
                  {parent.label}
                </Link>
                <span className="admin-page__title-sep"> / </span>
              </>
            )}
            {title}
          </h1>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}