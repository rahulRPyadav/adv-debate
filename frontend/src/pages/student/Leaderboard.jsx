import { Trophy, Medal } from "lucide-react";

import useStudentData from "../../hooks/useStudentData";

import {
  getLeaderboard,
} from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
  Card,
  EmptyState,
} from "../../components/student/PortalUI";

export default function Leaderboard() {
  const state = useStudentData(getLeaderboard);
  const { data } = state;

  return (
    <div className="space-y-6">

      <PageHeader
        title="Leaderboard"
        description="Rankings based on published debate performance."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {data && (
          <>
            <Card className="text-center">

              <Trophy
                size={42}
                className="mx-auto text-primary"
              />

              <p className="mt-3 text-sm text-muted">
                Your Overall Rank
              </p>

              <p className="mt-2 text-4xl font-bold text-primary">
                {data.myRank == null ? "—" : `#${data.myRank}`}
              </p>

              <p className="mt-2 text-xs text-muted">
                {data.count} ranked students
              </p>

            </Card>

            {data.leaderboard.length ? (
              <div className="space-y-3">

                {data.leaderboard.map((student) => (
                  <div
                    key={student.rank}
                    className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${
                      student.isMe
                        ? "border-primary bg-[#f8eee7]"
                        : "border-border bg-white"
                    }`}
                  >

                    <div className="w-9 shrink-0 text-center font-bold text-muted">

                      {student.rank <= 3 && (
                        <Medal
                          size={19}
                          className="mx-auto text-primary"
                        />
                      )}

                      #{student.rank}

                    </div>

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background font-bold text-primary">
                      {student.name?.charAt(0) || "S"}
                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="break-words text-sm font-semibold">
                        {student.name || "Student"}

                        {student.isMe && (
                          <span className="ml-2 text-xs text-primary">
                            You
                          </span>
                        )}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {student.totalDebates} debates · Best: {student.highestScore}
                      </p>

                    </div>

                    <div className="text-right">

                      <p className="text-xl font-bold text-primary">
                        {student.averageScore}
                      </p>

                      <p className="text-xs text-muted">
                        Average
                      </p>

                    </div>

                  </div>
                ))}

              </div>
            ) : (
              <EmptyState title="No Rankings Available" />
            )}

          </>
        )}

      </DataState>

    </div>
  );
}