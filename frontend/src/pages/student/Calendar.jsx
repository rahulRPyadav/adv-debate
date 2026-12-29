import useStudentData from "../../hooks/useStudentData";

import { getMyDebates } from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
} from "../../components/student/PortalUI";

import DebateCalendar from "../../components/common/DebateCalendar";

export default function Calendar() {
  const state = useStudentData(getMyDebates);

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Debate Calendar"
        description="View your assigned debates by date."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        <DebateCalendar
          debates={state.data?.debates || []}
          role="student"
        />

      </DataState>

    </div>
  );
}