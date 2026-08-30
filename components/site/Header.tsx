import Link from 'next/link';

export function Header() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          className="site-logo"
          href="/"
        >
          neoweb
        </Link>

        <nav
          className="site-nav"
          aria-label="Main navigation"
        >
          <Link className="site-nav-link" href="/articles">
            Articles
          </Link>

          <Link className="site-nav-link" href="/projects">
            Projects
          </Link>

          <Link className="site-nav-link" href="/notes">
            Notes
          </Link>
        </nav>
      </div>
    </header>
  );
}
