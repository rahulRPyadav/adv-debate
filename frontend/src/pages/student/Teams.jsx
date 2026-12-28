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

export default function Teams() {
  const state = useStudentData(getMyDebates);

  const debates = (state.data?.debates || []).filter(
    (debate) =>
      ["upcoming", "ongoing"].includes(debate.status)
  );

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Team"
        description="Know your assigned side and team members."
        onRefresh={state.refresh}
      />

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
          <EmptyState
            title="No Current Team"
            description="Team assignments will appear when a debate is scheduled."
          />
        )}

      </DataState>

    </div>
  );
}