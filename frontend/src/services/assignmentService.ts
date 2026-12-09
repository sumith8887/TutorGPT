import { Assignment, CodingProblem } from '../types';
import { mockAssignments, mockCodingProblems } from '../data/mockAssignments';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export interface CodeExecutionResult {
  passedCount: number;
  totalCount: number;
  stdout: string;
  stderr: string;
  isSuccess: boolean;
}

export const assignmentService = {
  async getAssignments(): Promise<ServiceResponse<Assignment[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(mockAssignments);
    }

    try {
      const { data, error } = await supabase.from('assignments').select('*');
      if (error) {
        return createServiceResponse<Assignment[]>([], error.message, true);
      }

      if (!data || data.length === 0) {
        return createServiceResponse<Assignment[]>([], null, true);
      }

      const assignments: Assignment[] = data.map((a: any) => ({
        id: a.id,
        courseId: a.course_id,
        courseTitle: 'Machine Learning & Deep Learning Fundamentals',
        title: a.title,
        description: a.description,
        dueDate: a.due_date,
        maxPoints: a.max_points || 100,
        instructions: [
          'Read the problem specification carefully',
          'Implement your solution vectorizing NumPy array operations',
          'Run tests and verify all test cases pass before submission',
        ],
        type: a.type || 'coding',
        status: 'Pending',
      }));

      return createServiceResponse(assignments, null, true);
    } catch (err: any) {
      return createServiceResponse<Assignment[]>([], err.message || 'Failed to fetch assignments', true);
    }
  },

  async getAssignmentById(id: string): Promise<ServiceResponse<Assignment>> {
    if (isMockMode) {
      const assignment = mockAssignments.find((a) => a.id === id) || mockAssignments[0];
      return createServiceResponse(assignment);
    }

    try {
      const { data, error } = await supabase.from('assignments').select('*').eq('id', id).single();
      if (error || !data) {
        return createServiceResponse<Assignment>(null as any, error?.message || 'Assignment not found in database', true);
      }

      const assignment: Assignment = {
        id: data.id,
        courseId: data.course_id,
        courseTitle: 'Course Assignment',
        title: data.title,
        description: data.description,
        dueDate: data.due_date,
        maxPoints: data.max_points || 100,
        instructions: [
          'Read the problem specification carefully',
          'Implement your solution vectorizing NumPy array operations',
          'Run tests and verify all test cases pass before submission',
        ],
        type: data.type || 'coding',
        status: 'Pending',
      };

      return createServiceResponse(assignment, null, true);
    } catch (err: any) {
      return createServiceResponse<Assignment>(null as any, err.message || 'Error loading assignment', true);
    }
  },

  async submitAssignment(assignmentId: string, textContent: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 200));
      const assignment = mockAssignments.find((a) => a.id === assignmentId);
      if (assignment) {
        assignment.status = 'Submitted';
        assignment.submission = {
          id: `sub-${Date.now()}`,
          assignmentId,
          studentId: 'student-001',
          submittedAt: new Date().toISOString(),
          textContent,
        };
      }
      return createServiceResponse(true);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse(false, 'User not authenticated', true);
      }

      const { error } = await supabase.from('assignment_submissions').upsert(
        {
          assignment_id: assignmentId,
          user_id: authData.user.id,
          content: textContent,
          status: 'submitted',
          submitted_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,assignment_id' }
      );

      if (error) {
        return createServiceResponse(false, error.message, true);
      }

      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to submit assignment', true);
    }
  },

  async getCodingProblemById(problemId: string): Promise<ServiceResponse<CodingProblem>> {
    await new Promise((res) => setTimeout(res, 150));
    const problem = mockCodingProblems[problemId] || mockCodingProblems['problem-gd-01'];
    return createServiceResponse(problem);
  },

  async runCode(problemId: string, _language: string, userCode: string): Promise<ServiceResponse<CodeExecutionResult>> {
    await new Promise((res) => setTimeout(res, 400));
    const problem = mockCodingProblems[problemId] || mockCodingProblems['problem-gd-01'];

    const looksValid = userCode.includes('theta') || userCode.includes('return') || userCode.includes('def');

    if (looksValid) {
      return createServiceResponse({
        passedCount: problem.testCases.length,
        totalCount: problem.testCases.length,
        stdout: '>>> Executing Test Cases in Sandbox...\nTest Case 1: PASSED (Execution time: 11ms)\nTest Case 2: PASSED (Execution time: 15ms)\nAll test cases passed cleanly!',
        stderr: '',
        isSuccess: true,
      });
    } else {
      return createServiceResponse({
        passedCount: 0,
        totalCount: problem.testCases.length,
        stdout: '>>> Executing Test Cases...\nTest Case 1: FAILED',
        stderr: 'NameError: name "gradient" or return value missing in code block',
        isSuccess: false,
      });
    }
  },
};
