import { SidebarProvider } from '@renderer/components/ui/sidebar'
import { Outlet } from 'react-router'
import { AppSidebar } from '@renderer/components/app-sidebar'

export default function RootLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="h-dvh flex-1 relative overflow-hidden flex flex-col">
        <div className="w-full h-full flex-1">
          <Outlet />
        </div>
      </main>
    </SidebarProvider>
  )
}
