// app/admin/(dashboard)/layout.tsx
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminFooter from '@/components/admin/AdminFooter';
import DevGridOverlay from '@/components/admin/DevGridOverlay';

export default function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="admin-shell">
      <DevGridOverlay />

      <AdminSidebar />

      <div className="admin-content">
        <AdminHeader />

        <main className="admin-main">
          {children}
        </main>

        <AdminFooter />
      </div>
    </div>
  );
}
