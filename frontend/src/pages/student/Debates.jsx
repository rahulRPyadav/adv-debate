import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";

import useStudentData from "../../hooks/useStudentData";

import { getMyDebates } from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
  EmptyState,
  DebateCard,
} from "../../components/student/PortalUI";

export default function Debates() {
  const state = useStudentData(getMyDebates);

  const [searchParams, setSearchParams] = useSearchParams();

  const focusId = searchParams.get("focus") || "";
  const globalQuery = searchParams.get("q") || "";

  const [search, setSearch] = useState(globalQuery);
  const [status, setStatus] = useState("all");

  useEffect(() => {
    if (focusId || globalQuery) {
      setSearch(globalQuery);
      setStatus("all");
    }
  }, [focusId, globalQuery]);

  const clearGlobalFocus = () => {
    const params = new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");

    setSearchParams(params, { replace: true });
  };

  const clearSelection = () => {
    setSearch("");
    setStatus("all");
    clearGlobalFocus();
  };

  const debates = (state.data?.debates || []).filter(
    (debate) => {
      if (focusId) {
        return String(debate._id) === focusId;
      }

      return (
        debate.topic
          .toLowerCase()
          .includes(search.trim().toLowerCase()) &&
        (status === "all" || debate.status === status)
      );
    }
  );

  useEffect(() => {
    if (!focusId || state.loading || state.error) return;

    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`student-debate-${focusId}`)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    });

    return () => cancelAnimationFrame(frame);

  }, [focusId, state.loading, state.error, state.data]);

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Debates"
        description="View your assigned debates and debate history."
        onRefresh={state.refresh}
      />

      <div className="flex flex-col gap-3 sm:flex-row">

        <div className="relative flex-1">

          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            value={search}
            aria-label="Search debates"
            onChange={(event) => {
              setSearch(event.target.value);
              if (focusId || globalQuery) {
                clearGlobalFocus();
              }
            }}
            placeholder="Search debates..."
            className="w-full rounded-xl border border-border bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          value={status}
          aria-label="Filter debates"
          onChange={(event) => {
            setStatus(event.target.value);
            if (focusId || globalQuery) {
              clearGlobalFocus();
            }
          }}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm"
        >
          <option value="all">All Debates</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

      </div>

      {/* Global Search Selection */}
      {focusId && (
        <section className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3">

          <p className="text-xs font-semibold text-primary">
            Showing selected debate
          </p>

          <button
            type="button"
            onClick={clearSelection}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
          >
            <X size={16} />
            Clear selection
          </button>

        </section>
      )}

      <DataState {...state}>

        {debates.length ? (
          <div className="grid items-start gap-4 xl:grid-cols-2">

            {debates.map((debate) => (
              <div
                key={debate._id}
                id={`student-debate-${debate._id}`}
                className={`min-w-0 rounded-2xl ${
                  String(debate._id) === focusId
                    ? "ring-2 ring-primary"
                    : ""
                }`}
              >
                <DebateCard
                  debate={debate}
                  showTeam
                />
              </div>
            ))}

          </div>
        ) : (
          <EmptyState title="No Debates Found" />
        )}

      </DataState>

    </div>
  );
}