import { useState } from "react";
import { Outlet } from "react-router-dom";

import { NotificationProvider } from "../context/NotificationContext";

import RouteContent from "../components/RouteContent";
import Sidebar from "../components/admin/Sidebar";
import Navbar from "../components/admin/Navbar";

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <NotificationProvider>

      <div className="min-h-screen bg-background">

        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="min-w-0 lg:ml-64">

          <Navbar
            onMenuClick={() => setSidebarOpen(true)}
          />

          <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">

            <RouteContent>
              <Outlet />
            </RouteContent>

          </main>

        </div>

      </div>

    </NotificationProvider>
  );
}