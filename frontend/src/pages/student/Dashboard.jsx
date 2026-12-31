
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
import DashboardCustomizer from "../../components/common/DashboardCustomizer";
// import PushNotificationSettings from "../../components/common/PushNotificationSettings";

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

// ==========================================
// QUICK LINKS
// ==========================================

const quickLinks = [
  { name: "My Debates", path: "debates", icon: MessagesSquare },
  { name: "My Team", path: "teams", icon: Users },
  { name: "Attendance", path: "attendance", icon: ClipboardCheck },
  { name: "Performance", path: "performance", icon: TrendingUp },
  { name: "Results", path: "results", icon: Trophy },
  { name: "Feedback", path: "feedback", icon: MessageSquare },
  { name: "Leaderboard", path: "leaderboard", icon: Medal },
];

const statClass = "col-span-1 md:col-span-3 xl:col-span-3";

// ==========================================
// UPCOMING DEBATE WIDGET
// ==========================================

function UpcomingDebate({ data }) {
  return (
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
  );
}

// ==========================================
// ONGOING DEBATES WIDGET
// ==========================================

function OngoingDebates({ data }) {
  return (
    <section className="space-y-3">

      <h2 className="text-lg font-semibold">
        Ongoing Debates
      </h2>

      {(data.ongoingDebates || []).map((debate) => (

        <DebateCard
          key={debate._id}
          debate={debate}
          showTeam
        />

      ))}

    </section>
  );
}

// ==========================================
// QUICK LINKS WIDGET
// ==========================================

function QuickLinks() {
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">

      {quickLinks.map(({ name, path, icon: Icon }) => (

        <Link
          key={path}
          to={`/student/${path}`}
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition hover:border-primary"
        >

          <Icon
            size={22}
            className="shrink-0 text-primary"
          />

          <span className="flex-1 text-sm font-medium">
            {name}
          </span>

          <ArrowRight
            size={15}
            className="hidden text-muted sm:block"
          />

        </Link>

      ))}

    </section>
  );
}

// ==========================================
// SCORE IMPROVEMENT WIDGET
// ==========================================

function ScoreImprovement({ improvement }) {
  return (
    <Card>

      <p className="text-sm text-muted">
        Score Improvement
      </p>

      <p
        className={`mt-2 text-2xl font-bold ${
          improvement > 0
            ? "text-success"
            : improvement < 0
              ? "text-danger"
              : "text-muted"
        }`}
      >

        {improvement > 0 ? "+" : ""}
        {improvement} points

      </p>

    </Card>
  );
}

// ==========================================
// LATEST FEEDBACK WIDGET
// ==========================================

function LatestFeedback({ data }) {
  return (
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
  );
}

// ==========================================
// RECENT DEBATES WIDGET
// ==========================================

function RecentDebates({ data }) {
  return (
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

      {data.recentDebates?.length ? (

        data.recentDebates.map((debate) => (

          <DebateCard
            key={debate._id}
            debate={debate}
          />

        ))

      ) : (

        <EmptyState title="No Assigned Debates" />

      )}

    </section>
  );
}

// ==========================================
// BUILD DASHBOARD WIDGETS
// ==========================================

function createWidgets(data) {
  if (!data) return [];

  const overview = data.overview || {};

  const stats = [
    {
      id: "my-debates",
      title: "My Debates",
      value: overview.totalDebates,
      icon: MessagesSquare,
      description: `${overview.completedDebates} completed`,
    },
    {
      id: "average-score",
      title: "Average Score",
      value: overview.averageScore ?? "—",
      icon: Star,
      description: "Out of 100",
    },
    {
      id: "attendance",
      title: "Attendance",
      value:
        overview.attendanceRate == null
          ? "—"
          : `${overview.attendanceRate}%`,
      icon: ClipboardCheck,
      description: "Marked attendance",
    },
    {
      id: "highest-score",
      title: "Highest Score",
      value: overview.highestScore ?? "—",
      icon: Trophy,
      description: "Personal best",
    },
  ];

  return [

    // Individual statistic cards
    ...stats.map(({ id, ...stat }) => ({
      id,
      title: stat.title,
      className: statClass,
      content: <StatCard {...stat} />,
    })),

    // Upcoming Debate
    {
      id: "upcoming-debate",
      title: "Upcoming Debate",
      className: "col-span-full",
      content: <UpcomingDebate data={data} />,
    },

    // Ongoing Debates
    {
      id: "ongoing-debates",
      title: "Ongoing Debates",
      className: "col-span-full",
      available: (data.ongoingDebates?.length || 0) > 0,
      content: <OngoingDebates data={data} />,
    },

    // Quick Links
    {
      id: "quick-links",
      title: "Quick Links",
      className: "col-span-full",
      content: <QuickLinks />,
    },

    // Score Trend
    {
      id: "score-trend",
      title: "Debate Score Trend",
      className: "col-span-full",
      content: (
        <DebateScoreTrend
          data={data.performanceTrend}
        />
      ),
    },

    // Score Improvement
    {
      id: "score-improvement",
      title: "Score Improvement",
      className: "col-span-full",
      available: overview.improvement != null,
      content: (
        <ScoreImprovement
          improvement={overview.improvement}
        />
      ),
    },

    // Skill Analysis
    {
      id: "skill-analysis",
      title: "Skill Analysis",
      className: "col-span-full",
      content: (
        <SkillAnalysis data={data.skillAnalysis} />
      ),
    },

    // Latest Feedback
    {
      id: "latest-feedback",
      title: "Latest Feedback",
      className: "col-span-full",
      content: <LatestFeedback data={data} />,
    },

    // Recent Debates
    {
      id: "recent-debates",
      title: "Recent Debates",
      className: "col-span-full",
      content: <RecentDebates data={data} />,
    },

  ];
}

// ==========================================
// MAIN STUDENT DASHBOARD
// ==========================================

export default function Dashboard() {
  const state = useStudentData(getDashboard);

  const { data, refresh } = state;

  const widgets = createWidgets(data);

  return (
    <div className="space-y-6">

      <PageHeader
        title={`Welcome back, ${
          data?.student?.name?.split(" ")[0] || "Student"
        }! 👋`}
        description="Every debate is a chance to become better."
        onRefresh={refresh}
      />

      {/* Push Notification Settings */}
      {/* <PushNotificationSettings /> */}

      <DataState {...state}>

        {data && (

          <DashboardCustomizer
            role="student"
            widgets={widgets}
          />

        )}

      </DataState>

    </div>
  );
}
