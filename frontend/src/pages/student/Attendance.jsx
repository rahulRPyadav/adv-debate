import {
  ClipboardCheck,
  UserCheck,
  UserX,
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";

import {
  AttendanceChart,
} from "../../components/analytics/AnalyticsCharts";

import {
  PageHeader,
  DataState,
  Card,
  EmptyState,
  StatusBadge,
  formatDate,
} from "../../components/student/PortalUI";

import useStudentData from "../../hooks/useStudentData";

import {
  getMyAttendance,
} from "../../services/studentPortalService";

export default function Attendance() {
  const state = useStudentData(getMyAttendance);
  const { data } = state;

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Attendance"
        description="Track your debate attendance records."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {data && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">

              <StatCard
                title="Marked Debates"
                value={data.stats.total}
                icon={ClipboardCheck}
                description="Total attendance records"
              />

              <StatCard
                title="Present"
                value={data.stats.present}
                icon={UserCheck}
                description="Debates attended"
              />

              <StatCard
                title="Absent"
                value={data.stats.absent}
                icon={UserX}
                description="Debates missed"
              />

            </div>

            <AttendanceChart data={data.stats} />

            <h2 className="text-lg font-semibold">
              Attendance History
            </h2>

            {data.history.length ? (
              <Card className="overflow-x-auto">

                <table className="w-full min-w-[550px] text-left text-sm">

                  <thead className="text-xs text-muted">
                    <tr>
                      <th className="p-3">Debate</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Team</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {data.history.map((item) => (
                      <tr
                        key={item.attendanceId}
                        className="border-t border-border"
                      >
                        <td className="p-3 font-medium">
                          {item.debate.topic}
                        </td>

                        <td className="p-3">
                          {formatDate(item.debate.date)}
                        </td>

                        <td className="p-3">
                          Team {item.team}
                        </td>

                        <td className="p-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}

                  </tbody>

                </table>

              </Card>
            ) : (
              <EmptyState title="No Attendance Records" />
            )}

          </>
        )}

      </DataState>

    </div>
  );
}