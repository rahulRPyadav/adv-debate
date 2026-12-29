import { useEffect, useState } from "react";

import {
  Users,
  Shuffle,
  Sparkles,
  Save,
  RotateCcw,
  CalendarDays,
  Clock,
  LoaderCircle,
  CircleCheck,
  Info,
  LockKeyhole,
  ArrowLeftRight,
  AlertCircle,
  Scale,
} from "lucide-react";

import toast from "react-hot-toast";

import StatCard from "../../components/admin/StatCard";
import TeamCard from "../../components/admin/TeamCard";

import { getDebates } from "../../services/debateService";

import {
  getTeams,
  generateTeams,
  saveTeams,
  resetTeams,
} from "../../services/teamService";

// ==========================================
// GENERATION MODES
// ==========================================

const generationModes = [
  {
    value: "random",
    title: "Random Generation",
    description: "Randomly distribute students into two teams.",
    icon: Shuffle,
  },
  {
    value: "smart",
    title: "Smart Generation",
    description: "Balance teams using previous debate performance.",
    icon: Sparkles,
  },
];

// ==========================================
// CALCULATE LIVE TEAM STRENGTH
// ==========================================

const calculateTeamStrength = (members) => {
  if (
    !members.length ||
    members.some(
      (student) =>
        !Number.isFinite(
          student.performance?.estimatedScore
        )
    )
  ) {
    return null;
  }

  const totalScore = members.reduce(
    (sum, student) =>
      sum + student.performance.estimatedScore,
    0
  );

  return {
    averageScore: totalScore / members.length,

    experiencedStudents: members.filter(
      (student) =>
        student.performance.debatesPlayed > 0
    ).length,

    newStudents: members.filter(
      (student) =>
        student.performance.isEstimated
    ).length,
  };
};

// ==========================================
// TEAM STRENGTH CARD
// ==========================================

function TeamStrengthCard({
  team,
  stats,
  members,
}) {
  const color =
    team === "A"
      ? "text-blue-600"
      : "text-primary";

  const progressColor =
    team === "A"
      ? "bg-blue-500"
      : "bg-primary";

  return (
    <div className="rounded-xl border border-border bg-background p-4">

      <div className="flex items-center justify-between">

        <h3 className="text-sm font-semibold">
          Team {team}
        </h3>

        <span className="text-xs text-muted">
          {members} Students
        </span>

      </div>

      <p className={`mt-3 text-3xl font-bold ${color}`}>
        {stats.averageScore.toFixed(2)}

        <span className="ml-1 text-sm font-normal text-muted">
          /100
        </span>
      </p>

      <p className="mt-1 text-xs text-muted">
        Estimated average score
      </p>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface">

        <div
          className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
          style={{
            width: `${Math.max(
              0,
              Math.min(100, stats.averageScore)
            )}%`,
          }}
        />

      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">

        <div className="rounded-lg bg-surface p-3">

          <p className="text-xs text-muted">
            With Results
          </p>

          <p className="mt-1 text-lg font-bold">
            {stats.experiencedStudents}
          </p>

        </div>

        <div className="rounded-lg bg-surface p-3">

          <p className="text-xs text-muted">
            No Results
          </p>

          <p className="mt-1 text-lg font-bold">
            {stats.newStudents}
          </p>

        </div>

      </div>

    </div>
  );
}

// ==========================================
// SMART TEAM BALANCE PREVIEW
// ==========================================

function TeamBalancePreview({
  balance,
  teamA,
  teamB,
}) {
  if (!balance) return null;

  if (!balance.hasHistory) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/10 p-4">

        <Info
          size={20}
          className="shrink-0 text-primary"
        />

        <div>

          <h3 className="text-sm font-semibold">
            No Performance History
          </h3>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            These participants do not have published debate
            results yet. Random teams have been generated
            instead.
          </p>

        </div>

      </div>
    );
  }

  const statsA = calculateTeamStrength(teamA);
  const statsB = calculateTeamStrength(teamB);

  if (!statsA || !statsB) return null;

  const difference = Math.abs(
    statsA.averageScore - statsB.averageScore
  );

  const withoutHistory =
    statsA.newStudents + statsB.newStudents;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">

      {/* Header */}
      <div className="flex items-start gap-3">

        <div className="rounded-xl bg-primary/10 p-3 text-primary">
          <Sparkles size={22} />
        </div>

        <div>

          <h2 className="font-semibold">
            Smart Team Balance
          </h2>

          <p className="mt-1 text-xs text-muted">
            Estimated comparison based on published debate
            results.
          </p>

        </div>

      </div>

      {/* Strength Cards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">

        <TeamStrengthCard
          team="A"
          stats={statsA}
          members={teamA.length}
        />

        <TeamStrengthCard
          team="B"
          stats={statsB}
          members={teamB.length}
        />

      </div>

      {/* Score Difference */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">

        <div className="flex items-center gap-2">

          <Scale
            size={20}
            className="text-primary"
          />

          <span className="text-sm font-medium">
            Team Score Difference
          </span>

        </div>

        <p className="text-lg font-bold text-primary">
          {difference.toFixed(2)}

          <span className="ml-1 text-xs font-medium text-muted">
            pts
          </span>
        </p>

      </div>

      {/* Estimate Information */}
      {withoutHistory > 0 && (

        <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">

          <Info size={16} className="shrink-0" />

          <p>
            {withoutHistory} students without previous results
            use an estimated score of{" "}
            {balance.fallbackScore}/100.
          </p>

        </div>

      )}

      <p className="mt-3 text-xs text-muted">
        Scores update automatically when students are swapped.
        A smaller difference indicates closer predicted team
        strength.
      </p>

    </section>
  );
}

// ==========================================
// MAIN TEAM GENERATOR
// ==========================================

export default function Teams() {
  const [debates, setDebates] = useState([]);
  const [debateId, setDebateId] = useState("");
  const [debate, setDebate] = useState(null);

  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);

  const [selected, setSelected] = useState(null);

  const [generationMode, setGenerationMode] =
    useState("random");

  const [balance, setBalance] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] =
    useState(false);

  const [action, setAction] = useState("");

  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [error, setError] = useState("");
  const [detailsError, setDetailsError] =
    useState("");

  // ==========================================
  // FETCH ALL DEBATES
  // ==========================================

  const fetchDebates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDebates();

      setDebates(response.debates || []);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to fetch debates"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebates();
  }, []);

  // ==========================================
  // LOAD SELECTED DEBATE TEAMS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    setDebate(null);
    setTeamA([]);
    setTeamB([]);
    setSelected(null);
    setBalance(null);
    setSaved(false);
    setDirty(false);
    setDetailsError("");

    if (!debateId) {
      setDetailsLoading(false);
      return;
    }

    const loadTeams = async () => {
      try {
        setDetailsLoading(true);

        const response = await getTeams(debateId);

        if (cancelled) return;

        const data = response.debate;

        setDebate(data);
        setTeamA(data.teamA || []);
        setTeamB(data.teamB || []);
        setSaved(Boolean(data.teamsGenerated));
      } catch (error) {
        if (cancelled) return;

        setDetailsError(
          error.response?.data?.message ||
            "Unable to load debate teams"
        );
      } finally {
        if (!cancelled) {
          setDetailsLoading(false);
        }
      }
    };

    loadTeams();

    return () => {
      cancelled = true;
    };
  }, [debateId]);

  // ==========================================
  // SELECT DEBATE
  // ==========================================

  const handleDebateChange = (e) => {
    const nextId = e.target.value;

    if (action) return;

    if (
      dirty &&
      !window.confirm(
        "You have unsaved team changes. Discard them?"
      )
    ) {
      return;
    }

    setDebateId(nextId);
  };

  const locked =
    Boolean(debate) &&
    debate.status !== "upcoming";

  const busy = Boolean(action);

  const hasTeams =
    teamA.length > 0 && teamB.length > 0;

  // ==========================================
  // GENERATE RANDOM OR SMART TEAMS
  // ==========================================

  const handleGenerate = async () => {
    if (!debateId || locked || busy) return;

    if (
      hasTeams &&
      !window.confirm(
        "Generate a new team arrangement?"
      )
    ) {
      return;
    }

    try {
      setAction("generate");

      const response = await generateTeams(
        debateId,
        generationMode
      );

      setTeamA(response.teamA || []);
      setTeamB(response.teamB || []);

      setBalance(response.balance || null);

      setSelected(null);
      setSaved(false);
      setDirty(true);

      toast.success(
        response.message ||
          "Teams generated successfully"
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to generate teams"
      );
    } finally {
      setAction("");
    }
  };

  // ==========================================
  // MANUAL STUDENT SWAPPING
  // ==========================================

  const handleSelectStudent = (team, id) => {
    if (locked || busy) return;

    if (!selected) {
      setSelected({ team, id });
      return;
    }

    // Deselect same student
    if (
      selected.team === team &&
      selected.id === id
    ) {
      setSelected(null);
      return;
    }

    // Select another student from same team
    if (selected.team === team) {
      setSelected({ team, id });
      return;
    }

    const studentAId =
      team === "A" ? id : selected.id;

    const studentBId =
      team === "B" ? id : selected.id;

    const studentA = teamA.find(
      (student) => student._id === studentAId
    );

    const studentB = teamB.find(
      (student) => student._id === studentBId
    );

    if (!studentA || !studentB) return;

    setTeamA((prev) =>
      prev.map((student) =>
        student._id === studentAId
          ? studentB
          : student
      )
    );

    setTeamB((prev) =>
      prev.map((student) =>
        student._id === studentBId
          ? studentA
          : student
      )
    );

    setSelected(null);
    setSaved(false);
    setDirty(true);

    toast.success("Students swapped successfully");
  };

  // ==========================================
  // SAVE FINAL TEAMS
  // ==========================================

  const handleSave = async () => {
    if (
      !debateId ||
      !hasTeams ||
      locked ||
      busy
    ) {
      return;
    }

    try {
      setAction("save");

      // Preserve performance preview after saving.
      const performanceMap = new Map(
        [...teamA, ...teamB]
          .filter((student) => student.performance)
          .map((student) => [
            String(student._id),
            student.performance,
          ])
      );

      const preservePerformance = (members) =>
        members.map((student) => {
          const performance = performanceMap.get(
            String(student._id)
          );

          return performance
            ? { ...student, performance }
            : student;
        });

      const data = {
        teamA: teamA.map((student) => student._id),
        teamB: teamB.map((student) => student._id),
      };

      const response = await saveTeams(
        debateId,
        data
      );

      setDebate(response.debate);

      setTeamA(
        preservePerformance(
          response.debate.teamA || []
        )
      );

      setTeamB(
        preservePerformance(
          response.debate.teamB || []
        )
      );

      setSelected(null);
      setSaved(true);
      setDirty(false);

      toast.success(response.message);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to save teams"
      );
    } finally {
      setAction("");
    }
  };

  // ==========================================
  // RESET TEAMS
  // ==========================================

  const handleReset = async () => {
    if (!debateId || locked || busy) return;

    const confirmed = window.confirm(
      "Are you sure you want to reset all teams for this debate?"
    );

    if (!confirmed) return;

    try {
      setAction("reset");

      const response = await resetTeams(debateId);

      setDebate(response.debate);
      setTeamA([]);
      setTeamB([]);

      setSelected(null);
      setBalance(null);
      setSaved(false);
      setDirty(false);

      toast.success(response.message);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to reset teams"
      );
    } finally {
      setAction("");
    }
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Team Generator
        </h1>

        <p className="mt-2 text-sm text-muted">
          Generate balanced debate teams and manage
          student assignments.
        </p>

      </section>

      {/* Debate Selection */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">

        <label
          htmlFor="select-debate"
          className="mb-3 block text-sm font-semibold"
        >
          Select Debate
        </label>

        {loading ? (

          <div className="flex items-center gap-3 py-3 text-sm text-muted">

            <LoaderCircle
              size={20}
              className="animate-spin text-primary"
            />

            Loading debates...

          </div>

        ) : error ? (

          <div className="space-y-3">

            <p className="text-sm text-danger">
              {error}
            </p>

            <button
              onClick={fetchDebates}
              className="text-sm font-medium text-primary"
            >
              Try Again
            </button>

          </div>

        ) : (

          <select
            id="select-debate"
            value={debateId}
            onChange={handleDebateChange}
            disabled={busy}
            className="w-full rounded-xl border border-border bg-surface px-4 py-3.5 text-sm outline-none focus:border-primary"
          >

            <option value="">
              Choose a debate
            </option>

            {debates.map((item) => (

              <option
                key={item._id}
                value={item._id}
              >
                {item.topic} — {item.date} ({item.status})
              </option>

            ))}

          </select>

        )}

        {!loading && !error && debates.length === 0 && (

          <p className="mt-3 text-sm text-muted">
            Create a debate from the Debates module first.
          </p>

        )}

        {debate && !detailsLoading && (

          <div className="mt-5 flex flex-wrap gap-5 border-t border-border pt-5 text-sm text-muted">

            <span className="flex items-center gap-2">

              <CalendarDays size={17} />

              {new Date(
                `${debate.date}T00:00:00`
              ).toLocaleDateString("en-IN")}

            </span>

            <span className="flex items-center gap-2">
              <Clock size={17} />
              {debate.time}
            </span>

            <span className="flex items-center gap-2">
              <Users size={17} />
              {debate.participants?.length || 0} Participants
            </span>

            <span className="capitalize">
              Status: {debate.status}
            </span>

          </div>

        )}

      </section>

      {/* Loading Details */}
      {detailsLoading && (

        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading debate teams...
          </p>

        </div>

      )}

      {/* Details Error */}
      {detailsError && (

        <div className="flex items-center gap-3 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">

          <AlertCircle size={20} className="shrink-0" />

          {detailsError}. Please select the debate again.

        </div>

      )}

      {/* Empty State */}
      {!debateId && !loading && (

        <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-surface p-6 text-center">

          <div className="mb-5 rounded-2xl bg-primary/10 p-5 text-primary">

            <Shuffle size={36} />

          </div>

          <h2 className="text-lg font-semibold">
            Ready to Generate Teams?
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Select a debate to automatically divide
            participating students into two balanced teams.
          </p>

        </section>

      )}

      {debate && !detailsLoading && (

        <>

          {/* Statistics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

            <StatCard
              title="Total Participants"
              value={debate.participants?.length || 0}
              icon={Users}
              description="Selected students"
            />

            <StatCard
              title="Team A"
              value={teamA.length}
              icon={Users}
              description="For the topic"
            />

            <StatCard
              title="Team B"
              value={teamB.length}
              icon={Users}
              description="Against the topic"
            />

          </section>

          {/* Locked Notice */}
          {locked && (

            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-sm text-muted">

              <LockKeyhole
                size={20}
                className="shrink-0"
              />

              Teams are locked because this debate is{" "}
              {debate.status}.

            </div>

          )}

          {/* Saved Notice */}
          {saved && !dirty && (

            <div className="flex items-center gap-3 rounded-xl border border-success/20 bg-success/10 p-4 text-sm font-medium text-success">

              <CircleCheck size={20} />

              Teams have been saved successfully.

            </div>

          )}

          {/* Unsaved Notice */}
          {dirty && (

            <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 p-4 text-sm text-primary">

              <Info size={20} />

              You have unsaved team changes.

            </div>

          )}

          {/* Generation Options */}
          {!locked && (

            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">

              <h2 className="font-semibold">
                Team Generation Mode
              </h2>

              <p className="mt-1 text-xs text-muted">
                Choose how students should be divided.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">

                {generationModes.map((mode) => {
                  const Icon = mode.icon;

                  const active =
                    generationMode === mode.value;

                  return (
                    <button
                      key={mode.value}
                      type="button"
                      disabled={busy}
                      aria-pressed={active}
                      onClick={() =>
                        setGenerationMode(mode.value)
                      }
                      className={`rounded-xl border p-4 text-left transition disabled:opacity-50 ${
                        active
                          ? "border-primary bg-primary/10"
                          : "border-border bg-background hover:border-primary/40"
                      }`}
                    >

                      <div className="flex items-center justify-between gap-3">

                        <div className={`rounded-lg p-2.5 ${
                          active
                            ? "bg-primary/10 text-primary"
                            : "bg-surface text-muted"
                        }`}
                        >

                          <Icon size={21} />

                        </div>

                        {active && (
                          <CircleCheck
                            size={19}
                            className="text-primary"
                          />
                        )}

                      </div>

                      <h3 className={`mt-3 text-sm font-semibold ${
                        active ? "text-primary" : ""
                      }`}
                      >
                        {mode.title}
                      </h3>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {mode.description}
                      </p>

                    </button>
                  );
                })}

              </div>

              {generationMode === "smart" && (

                <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">

                  <Info
                    size={17}
                    className="shrink-0 text-primary"
                  />

                  <p>
                    Smart Generation uses previous published
                    debate scores to reduce the difference
                    between team strengths.
                  </p>

                </div>

              )}

              {/* Generate Button */}
              <div className="mt-5 flex justify-end border-t border-border pt-4">

                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={
                    busy ||
                    (debate.participants?.length || 0) < 2
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
                >

                  {action === "generate" ? (

                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                  ) : generationMode === "smart" ? (

                    <Sparkles size={18} />

                  ) : (

                    <Shuffle size={18} />

                  )}

                  {action === "generate"
                    ? "Generating..."
                    : generationMode === "smart"
                    ? hasTeams
                      ? "Regenerate Smart Teams"
                      : "Generate Smart Teams"
                    : hasTeams
                    ? "Regenerate Random Teams"
                    : "Generate Random Teams"}

                </button>

              </div>

            </section>

          )}

          {/* Smart Balance Preview */}
          {hasTeams && balance && (

            <TeamBalancePreview
              balance={balance}
              teamA={teamA}
              teamB={teamB}
            />

          )}

          {/* Team Cards */}
          <section className="grid items-start gap-5 lg:grid-cols-2">

            <TeamCard
              team="A"
              members={teamA}
              selected={selected}
              onSelect={handleSelectStudent}
              disabled={locked || busy}
            />

            <TeamCard
              team="B"
              members={teamB}
              selected={selected}
              onSelect={handleSelectStudent}
              disabled={locked || busy}
            />

          </section>

          {/* Swap Instructions */}
          {hasTeams && !locked && (

            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-sm text-muted">

              <ArrowLeftRight
                size={20}
                className="shrink-0 text-primary"
              />

              {selected
                ? `Now select a student from Team ${
                    selected.team === "A" ? "B" : "A"
                  } to swap.`
                : "Click one student from each team to swap their positions."}

            </div>

          )}

          {/* Footer Actions */}
          {!locked && hasTeams && (

            <section className="flex flex-wrap justify-end gap-3">

              <button
                onClick={handleReset}
                disabled={busy}
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
              >

                {action === "reset" ? (

                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                ) : (

                  <RotateCcw size={18} />

                )}

                Reset Teams

              </button>

              <button
                onClick={handleSave}
                disabled={busy || (saved && !dirty)}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >

                {action === "save" ? (

                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                ) : saved && !dirty ? (

                  <CircleCheck size={18} />

                ) : (

                  <Save size={18} />

                )}

                {action === "save"
                  ? "Saving..."
                  : saved && !dirty
                  ? "Teams Saved"
                  : "Save Teams"}

              </button>

            </section>

          )}

        </>

      )}

    </div>
  );
}