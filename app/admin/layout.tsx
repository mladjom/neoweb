// app/admin/layout.tsx
//
// Deliberately minimal: this wraps EVERY /admin route, including
// /admin/login. The sidebar/header/footer shell (which assumes an
// authenticated user — logout action, current-user lookup) lives
// one level down in (dashboard)/layout.tsx instead, via a route
// group, so the login page renders standalone.
import './admin.css';

import { NextIntlClientProvider } from 'next-intl';

import messages from '@/messages/en.json';

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <NextIntlClientProvider locale="en" messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}