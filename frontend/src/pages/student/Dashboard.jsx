import { Link } from "react-router-dom";

import {
  MessagesSquare,
  Star,
  ClipboardCheck,
  Trophy,
  ArrowRight,
  TrendingUp,
  Users,
  Medal,
  MessageSquare,
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";

import {
  PageHeader,
  DataState,
  Card,
  EmptyState,
  DebateCard,
  FeedbackCard,
} from "../../components/student/PortalUI";

import {
  DebateScoreTrend,
  SkillAnalysis,
} from "../../components/analytics/AnalyticsCharts";

import useStudentData from "../../hooks/useStudentData";

import {
  getDashboard,
} from "../../services/studentPortalService";

const quickLinks = [
  { name: "My Debates", path: "debates", icon: MessagesSquare },
  { name: "My Team", path: "teams", icon: Users },
  { name: "Attendance", path: "attendance", icon: ClipboardCheck },
  { name: "Performance", path: "performance", icon: TrendingUp },
  { name: "Results", path: "results", icon: Trophy },
  { name: "Feedback", path: "feedback", icon: MessageSquare },
  { name: "Leaderboard", path: "leaderboard", icon: Medal },
];

export default function Dashboard() {
  const state = useStudentData(getDashboard);
  const { data, refresh } = state;

  const overview = data?.overview;

  return (
    <div className="space-y-6">

      <PageHeader
        title={`Welcome back, ${data?.student?.name?.split(" ")[0] || "Student"}! 👋`}
        description="Every debate is a chance to become better."
        onRefresh={refresh}
      />

      <DataState {...state}>

        {data && (
          <>
            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

              <StatCard
                title="My Debates"
                value={overview.totalDebates}
                icon={MessagesSquare}
                description={`${overview.completedDebates} completed`}
              />

              <StatCard
                title="Average Score"
                value={overview.averageScore ?? "—"}
                icon={Star}
                description="Out of 100"
              />

              <StatCard
                title="Attendance"
                value={
                  overview.attendanceRate == null
                    ? "—"
                    : `${overview.attendanceRate}%`
                }
                icon={ClipboardCheck}
                description="Marked attendance"
              />

              <StatCard
                title="Highest Score"
                value={overview.highestScore ?? "—"}
                icon={Trophy}
                description="Personal best"
              />

            </section>

            <section className="space-y-3">

              <h2 className="text-lg font-semibold">
                Upcoming Debate
              </h2>

              {data.upcomingDebate ? (
                <DebateCard
                  debate={data.upcomingDebate}
                  showTeam
                />
              ) : (
                <EmptyState
                  title="No Upcoming Debate"
                  description="Your next assigned debate will appear here."
                />
              )}

            </section>

            {data.ongoingDebates.length > 0 && (
              <section className="space-y-3">

                <h2 className="text-lg font-semibold">
                  Ongoing Debates
                </h2>

                {data.ongoingDebates.map((debate) => (
                  <DebateCard
                    key={debate._id}
                    debate={debate}
                    showTeam
                  />
                ))}

              </section>
            )}

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">

              {quickLinks.map(({ name, path, icon: Icon }) => (
                <Link
                  key={path}
                  to={`/student/${path}`}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 transition hover:border-primary"
                >
                  <Icon size={22} className="shrink-0 text-primary" />

                  <span className="flex-1 text-sm font-medium">
                    {name}
                  </span>

                  <ArrowRight size={15} className="hidden text-muted sm:block" />
                </Link>
              ))}

            </section>

            <DebateScoreTrend
              data={data.performanceTrend}
            />

            {overview.improvement != null && (
              <Card>

                <p className="text-sm text-muted">
                  Score Improvement
                </p>

                <p
                  className={`mt-2 text-2xl font-bold ${
                    overview.improvement > 0
                      ? "text-success"
                      : overview.improvement < 0
                      ? "text-danger"
                      : "text-muted"
                  }`}
                >
                  {overview.improvement > 0 ? "+" : ""}
                  {overview.improvement} points
                </p>

              </Card>
            )}

            <SkillAnalysis data={data.skillAnalysis} />

            <section className="space-y-3">

              <h2 className="text-lg font-semibold">
                Latest Feedback
              </h2>

              {data.latestFeedback ? (
                <FeedbackCard item={data.latestFeedback} />
              ) : (
                <EmptyState
                  title="No Feedback Yet"
                  description="Published evaluator feedback will appear here."
                />
              )}

            </section>

            <section className="space-y-3">

              <div className="flex items-center justify-between">

                <h2 className="text-lg font-semibold">
                  Recent Debates
                </h2>

                <Link
                  to="/student/debates"
                  className="text-sm font-medium text-primary"
                >
                  View All
                </Link>

              </div>

              {data.recentDebates.length ? (
                data.recentDebates.map((debate) => (
                  <DebateCard key={debate._id} debate={debate} />
                ))
              ) : (
                <EmptyState title="No Assigned Debates" />
              )}

            </section>

          </>
        )}

      </DataState>

    </div>
  );
}