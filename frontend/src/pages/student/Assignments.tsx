import React, { useEffect, useState } from 'react';
import { Assignment } from '../../types';
import { assignmentService } from '../../services/assignmentService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { AssignmentCard } from '../../components/assignments/AssignmentCard';
import { Loader } from '../../components/common/Loader';
import { EmptyState } from '../../components/common/EmptyState';

export const Assignments: React.FC = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadAssignments() {
      setIsLoading(true);
      const res = await assignmentService.getAssignments();
      if (res.data) {
        setAssignments(res.data);
        setContext({
          contentType: 'general',
          courseTitle: 'Assignments Portal',
        });
      }
      setIsLoading(false);
    }
    loadAssignments();
  }, [setContext]);

  if (isLoading) return <Loader label="Loading assignments..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Assignments</h1>
        <p className="text-xs text-slate-500">Track and submit course assignments for instructor evaluation.</p>
      </div>

      {assignments.length === 0 ? (
        <EmptyState title="No assignments pending" description="Great job! You have completed all active course assignments." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assignments.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} />
          ))}
        </div>
      )}
    </div>
  );
};
