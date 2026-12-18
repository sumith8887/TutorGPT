import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Assignment } from '../../types';
import { assignmentService } from '../../services/assignmentService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { AssignmentDetails as DetailsView } from '../../components/assignments/AssignmentDetails';
import { SubmissionForm } from '../../components/assignments/SubmissionForm';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';

export const AssignmentDetails: React.FC = () => {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { setContext } = useTutorContext();

  const loadDetail = useCallback(async () => {
    if (!assignmentId) return;
    setIsLoading(true);
    const res = await assignmentService.getAssignmentById(assignmentId);
    if (res.data) {
      setAssignment(res.data);
      setContext({
        contentType: 'general',
        courseId: res.data.courseId,
        courseTitle: res.data.courseTitle,
        topic: res.data.title,
      });
    }
    setIsLoading(false);
  }, [assignmentId, setContext]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSubmit = async (textContent: string, file?: File | null) => {
    if (!assignmentId) return;
    setSubmitError(null);
    const res = await assignmentService.submitAssignment(assignmentId, textContent, file);
    if (res.data) {
      await loadDetail();
    } else {
      setSubmitError(res.error || 'Failed to submit assignment.');
    }
  };

  if (isLoading) return <Loader label="Loading assignment details..." />;
  if (!assignment) return <ErrorState title="Assignment Not Found" message="The requested assignment does not exist." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DetailsView assignment={assignment} />
        </div>
        <div>
          <SubmissionForm
            onSubmit={handleSubmit}
            isSubmitted={assignment.status === 'Submitted' || assignment.status === 'Graded'}
            submission={assignment.submission}
            maxPoints={assignment.maxPoints}
            submitError={submitError}
          />
        </div>
      </div>
    </div>
  );
};
