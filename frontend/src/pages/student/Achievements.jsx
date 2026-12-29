import { useState } from "react";

import {
  Trophy,
  LockKeyhole,
  Medal,
  ChartNoAxesCombined,
} from "lucide-react";

import useStudentData from "../../hooks/useStudentData";

import {
  getMyAchievements,
} from "../../services/achievementService";

import AchievementCard from "../../components/common/AchievementCard";

import {
  PageHeader,
  DataState,
  Card,
  EmptyState,
} from "../../components/student/PortalUI";

const filters = [
  { value: "all", label: "All Badges" },
  { value: "unlocked", label: "Unlocked" },
  { value: "locked", label: "Locked" },
];

export default function Achievements() {
  const state = useStudentData(getMyAchievements);

  const [filter, setFilter] = useState("all");

  const achievements =
    state.data?.achievements || [];

  const summary = state.data?.summary || {};
  const stats = state.data?.stats || {};

  const completionPercentage = Math.max(
    0,
    Math.min(
      100,
      Number(summary.completionPercentage) || 0
    )
  );

  const filteredAchievements = achievements.filter(
    (achievement) => {
      if (filter === "unlocked") {
        return achievement.unlocked;
      }

      if (filter === "locked") {
        return !achievement.unlocked;
      }

      return true;
    }
  );

  const summaryCards = [
    {
      title: "Total Achievements",
      value: summary.totalAchievements ?? 0,
      icon: Medal,
      color: "text-primary",
      background: "bg-primary/10",
    },
    {
      title: "Unlocked",
      value: summary.unlockedAchievements ?? 0,
      icon: Trophy,
      color: "text-success",
      background: "bg-success/10",
    },
    {
      title: "Locked",
      value: summary.lockedAchievements ?? 0,
      icon: LockKeyhole,
      color: "text-muted",
      background: "bg-background",
    },
  ];

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Achievements"
        description="Earn badges and track your debate milestones."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {/* Achievement Statistics */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          {summaryCards.map((item) => {

            const Icon = item.icon;

            return (
              <Card key={item.title}>

                <div className="flex items-center gap-3">

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.background} ${item.color}`}
                  >
                    <Icon size={22} />
                  </div>

                  <div>

                    <p className="text-xs text-muted">
                      {item.title}
                    </p>

                    <p className="mt-1 text-2xl font-bold">
                      {item.value}
                    </p>

                  </div>

                </div>

              </Card>
            );

          })}

        </section>

        {/* Overall Progress */}
        <Card>

          <div className="flex items-start justify-between gap-3">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <ChartNoAxesCombined size={23} />
              </div>

              <div>

                <h2 className="font-semibold">
                  Achievement Progress
                </h2>

                <p className="mt-1 text-xs text-muted">
                  {summary.unlockedAchievements ?? 0} of{" "}
                  {summary.totalAchievements ?? 0} badges earned
                </p>

              </div>

            </div>

            <p className="text-2xl font-bold text-primary">
              {completionPercentage}%
            </p>

          </div>

          <div
            role="progressbar"
            aria-label="Overall achievement progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completionPercentage}
            className="mt-5 h-3 overflow-hidden rounded-full bg-background"
          >

            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{
                width: `${completionPercentage}%`,
              }}
            />

          </div>

          {/* Performance Statistics */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">

            {[
              ["Debate Results", stats.totalDebates ?? 0],

              [
                "Highest Score",
                stats.highestScore == null
                  ? "—"
                  : `${stats.highestScore}/100`,
              ],

              [
                "Average Score",
                stats.averageScore == null
                  ? "—"
                  : `${stats.averageScore}/100`,
              ],

              [
                "Best Speaker",
                stats.bestSpeakerAwards ?? 0,
              ],
            ].map(([label, value]) => (

              <div
                key={label}
                className="rounded-xl bg-background p-3"
              >

                <p className="text-xs text-muted">
                  {label}
                </p>

                <p className="mt-2 text-lg font-bold">
                  {value}
                </p>

              </div>

            ))}

          </div>

        </Card>

        {/* Achievement Filters */}
        <section>

          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

            <h2 className="text-lg font-semibold">
              Badge Collection
            </h2>

            <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1">

              {filters.map((item) => (

                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                    filter === item.value
                      ? "bg-primary/10 text-primary"
                      : "text-muted hover:bg-background"
                  }`}
                >
                  {item.label}
                </button>

              ))}

            </div>

          </div>

          {/* Badge Grid */}
          {filteredAchievements.length ? (

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

              {filteredAchievements.map((achievement) => (

                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                />

              ))}

            </div>

          ) : (

            <EmptyState
              title={
                filter === "unlocked"
                  ? "No Badges Unlocked Yet"
                  : filter === "locked"
                  ? "No Locked Badges"
                  : "No Achievements Found"
              }
              description={
                filter === "unlocked"
                  ? "Participate in debates and earn your first achievement."
                  : undefined
              }
            />

          )}

        </section>

      </DataState>

    </div>
  );
}