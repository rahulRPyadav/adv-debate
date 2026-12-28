import { useState } from "react";
import { Outlet } from "react-router-dom";

import { NotificationProvider } from "../context/NotificationContext";

import RouteContent from "../components/RouteContent";
import StudentSidebar from "../components/student/StudentSidebar";
import StudentNavbar from "../components/student/StudentNavbar";

export default function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <NotificationProvider>

      <div className="min-h-screen bg-background">

        <StudentSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="min-w-0 lg:ml-64">

          <StudentNavbar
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