import useStudentData from "../../hooks/useStudentData";

import {
  getMyFeedback,
} from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
  EmptyState,
  FeedbackCard,
} from "../../components/student/PortalUI";

export default function Feedback() {
  const state = useStudentData(getMyFeedback);

  const feedback = state.data?.feedback || [];

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Feedback"
        description="Learn from your evaluator and improve your speaking skills."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {feedback.length ? (
          feedback.map((item) => (
            <FeedbackCard
              key={item.debateId}
              item={item}
            />
          ))
        ) : (
          <EmptyState
            title="No Feedback Yet"
            description="Your published strengths, improvements and feedback will appear here."
          />
        )}

      </DataState>

    </div>
  );
}