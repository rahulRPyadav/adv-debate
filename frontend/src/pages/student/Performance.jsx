import {
  Star,
  Trophy,
  MessagesSquare,
  TrendingUp,
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";

import {
  DebateScoreTrend,
  SkillAnalysis,
} from "../../components/analytics/AnalyticsCharts";

import {
  PageHeader,
  DataState,
  EmptyState,
  FeedbackCard,
} from "../../components/student/PortalUI";

import useStudentData from "../../hooks/useStudentData";

import {
  getMyPerformance,
} from "../../services/studentPortalService";

export default function Performance() {
  const state = useStudentData(getMyPerformance);
  const { data } = state;

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Performance"
        description="Understand your skills, scores and personal growth."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {data && (
          <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

              <StatCard
                title="Average Score"
                value={data.stats.averageScore ?? "—"}
                icon={Star}
                description="Published scores"
              />

              <StatCard
                title="Highest Score"
                value={data.stats.highestScore ?? "—"}
                icon={Trophy}
                description="Personal best"
              />

              <StatCard
                title="Evaluated Debates"
                value={data.stats.evaluatedDebates}
                icon={MessagesSquare}
                description="Published evaluations"
              />

              <StatCard
                title="Improvement"
                value={
                  data.stats.improvement == null
                    ? "—"
                    : `${data.stats.improvement > 0 ? "+" : ""}${data.stats.improvement}`
                }
                icon={TrendingUp}
                description="First vs latest score"
              />

            </div>

            <DebateScoreTrend data={data.history} />

            <SkillAnalysis data={data.skillAnalysis} />

            <h2 className="text-lg font-semibold">
              Evaluation History
            </h2>

            {data.history.length ? (
              [...data.history].reverse().map((item) => (
                <FeedbackCard
                  key={item.debateId}
                  item={item}
                />
              ))
            ) : (
              <EmptyState title="No Published Evaluations" />
            )}

          </>
        )}

      </DataState>

    </div>
  );
}