import { useEffect, useState } from "react";

import {
  Users,
  Shuffle,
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

export default function Teams() {
  const [debates, setDebates] = useState([]);
  const [debateId, setDebateId] = useState("");
  const [debate, setDebate] = useState(null);

  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);

  const [selected, setSelected] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [action, setAction] = useState("");

  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");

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
    Boolean(debate) && debate.status !== "upcoming";

  const busy = Boolean(action);

  const hasTeams =
    teamA.length > 0 && teamB.length > 0;

  // ==========================================
  // GENERATE RANDOM TEAMS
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

      const response = await generateTeams(debateId);

      setTeamA(response.teamA || []);
      setTeamB(response.teamB || []);

      setSelected(null);
      setSaved(false);
      setDirty(true);

      toast.success("Teams generated successfully");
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

      const data = {
        teamA: teamA.map((student) => student._id),
        teamB: teamB.map((student) => student._id),
      };

      const response = await saveTeams(
        debateId,
        data
      );

      setDebate(response.debate);

      setTeamA(response.debate.teamA || []);
      setTeamB(response.debate.teamB || []);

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
      <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">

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
            className="w-full rounded-xl border border-border bg-white px-4 py-3.5 text-sm outline-none focus:border-primary"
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

        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-white">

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

        <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-danger">

          <AlertCircle size={20} />

          {detailsError}. Please select the debate again.

        </div>

      )}

      {/* Empty State */}
      {!debateId && !loading && (

        <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

          <div className="mb-5 rounded-2xl bg-[#f8eee7] p-5 text-primary">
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

            <div className="flex items-center gap-3 rounded-xl border border-border bg-white p-4 text-sm text-muted">

              <LockKeyhole size={20} />

              Teams are locked because this debate is{" "}
              {debate.status}.

            </div>

          )}

          {/* Saved Notice */}
          {saved && !dirty && (

            <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-4 text-sm font-medium text-success">

              <CircleCheck size={20} />

              Teams have been saved successfully.

            </div>

          )}

          {/* Unsaved Notice */}
          {dirty && (

            <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-700">

              <Info size={20} />

              You have unsaved team changes.

            </div>

          )}

          {/* Generate Button */}
          {!locked && (

            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center">

              <div>

                <h2 className="font-semibold">
                  Automatic Team Generation
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Randomly distribute participants into
                  two balanced teams.
                </p>

              </div>

              <button
                onClick={handleGenerate}
                disabled={
                  busy ||
                  (debate.participants?.length || 0) < 2
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >

                {action === "generate" ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Shuffle size={18} />
                )}

                {action === "generate"
                  ? "Generating..."
                  : hasTeams
                  ? "Regenerate Teams"
                  : "Generate Teams"}

              </button>

            </section>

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

            <div className="flex items-center gap-3 rounded-xl border border-border bg-white p-4 text-sm text-muted">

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
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-5 py-3 text-sm font-medium text-danger hover:bg-red-50 disabled:opacity-50"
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