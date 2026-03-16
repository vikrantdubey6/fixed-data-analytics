import Header from '@/components/header';
import Sidebar from '@/components/sidebar';
import ProtectedRoute from '@/components/protected-route';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ProtectedRoute>
      <div className="flex min-h-screen w-full bg-muted/40">
        <Sidebar />
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14 w-full">
          <Header />
          <main className="flex-1 p-4 sm:px-6 sm:py-0 md:p-8">
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
