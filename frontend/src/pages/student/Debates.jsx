import { useState } from "react";
import { Search } from "lucide-react";

import useStudentData from "../../hooks/useStudentData";

import {
  getMyDebates,
} from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
  EmptyState,
  DebateCard,
} from "../../components/student/PortalUI";

export default function Debates() {
  const state = useStudentData(getMyDebates);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const debates = (state.data?.debates || []).filter(
    (debate) =>
      debate.topic.toLowerCase().includes(search.toLowerCase()) &&
      (status === "all" || debate.status === status)
  );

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
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search debates..."
            className="w-full rounded-xl border border-border bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm"
        >
          <option value="all">All Debates</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

      </div>

      <DataState {...state}>

        {debates.length ? (
          <div className="grid items-start gap-4 xl:grid-cols-2">

            {debates.map((debate) => (
              <DebateCard
                key={debate._id}
                debate={debate}
                showTeam
              />
            ))}

          </div>
        ) : (
          <EmptyState title="No Debates Found" />
        )}

      </DataState>

    </div>
  );
}