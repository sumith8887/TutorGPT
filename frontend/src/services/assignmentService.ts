import { Assignment, CodingProblem, CodingSubmission, SubmissionStatus, TestCase } from '../types';
import { mockAssignments, mockCodingProblems } from '../data/mockAssignments';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, ragServiceUrl, isMockMode } from '../lib/supabase';

export interface CodeExecutionResult {
  passedCount: number;
  totalCount: number;
  stdout: string;
  stderr: string;
  isSuccess: boolean;
  isConfigBlocker?: boolean;
}

function mapSubmissionStatus(subStatus: string | undefined, dueDate: string): SubmissionStatus {
  if (subStatus === 'graded') return 'Graded';
  if (subStatus === 'submitted') return 'Submitted';
  if (new Date(dueDate).getTime() < Date.now()) return 'Overdue';
  return 'Pending';
}

export const assignmentService = {
  async getAssignments(): Promise<ServiceResponse<Assignment[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      return createServiceResponse(mockAssignments);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;

      const [{ data, error }, { data: subs }] = await Promise.all([
        supabase
          .from('assignments')
          .select('*, courses(id, title)')
          .order('due_date', { ascending: true }),
        userId
          ? supabase.from('assignment_submissions').select('*').eq('user_id', userId)
          : Promise.resolve({ data: [] as any[] }),
      ]);

      if (error) {
        return createServiceResponse<Assignment[]>([], error.message, true);
      }

      const subByAssignment = new Map<string, any>();
      (subs || []).forEach((s: any) => subByAssignment.set(s.assignment_id, s));

      const assignments: Assignment[] = (data || []).map((a: any) => {
        const sub = subByAssignment.get(a.id);
        return {
          id: a.id,
          courseId: a.course_id,
          courseTitle: a.courses?.title || 'Course Assignment',
          title: a.title,
          description: a.description,
          dueDate: a.due_date,
          maxPoints: a.max_points || 100,
          instructions: Array.isArray(a.instructions) && a.instructions.length > 0
            ? a.instructions
            : ['Read the assignment prompt carefully.', 'Submit your solution and verify before the deadline.'],
          type: a.type || 'coding',
          status: mapSubmissionStatus(sub?.status, a.due_date),
          submission: sub
            ? {
                id: sub.id,
                assignmentId: sub.assignment_id,
                studentId: sub.user_id,
                submittedAt: sub.submitted_at,
                textContent: sub.content,
                fileUrl: sub.file_url,
                gradePoints: sub.grade ?? undefined,
                feedback: sub.feedback ?? undefined,
              }
            : undefined,
        };
      });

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
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;

      const [{ data, error }, { data: sub }] = await Promise.all([
        supabase.from('assignments').select('*, courses(id, title)').eq('id', id).single(),
        userId
          ? supabase
              .from('assignment_submissions')
              .select('*')
              .eq('assignment_id', id)
              .eq('user_id', userId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (error || !data) {
        return createServiceResponse<Assignment>(null as any, error?.message || 'Assignment not found in database', true);
      }

      const assignment: Assignment = {
        id: data.id,
        courseId: data.course_id,
        courseTitle: data.courses?.title || 'Course Assignment',
        title: data.title,
        description: data.description,
        dueDate: data.due_date,
        maxPoints: data.max_points || 100,
        instructions: Array.isArray(data.instructions) && data.instructions.length > 0
          ? data.instructions
          : ['Read the assignment specification carefully.', 'Submit your response or file below.'],
        type: data.type || 'coding',
        status: mapSubmissionStatus(sub?.status, data.due_date),
        submission: sub
          ? {
              id: sub.id,
              assignmentId: sub.assignment_id,
              studentId: sub.user_id,
              submittedAt: sub.submitted_at,
              textContent: sub.content,
              fileUrl: sub.file_url,
              gradePoints: sub.grade ?? undefined,
              feedback: sub.feedback ?? undefined,
            }
          : undefined,
      };

      return createServiceResponse(assignment, null, true);
    } catch (err: any) {
      return createServiceResponse<Assignment>(null as any, err.message || 'Error loading assignment', true);
    }
  },

  async submitAssignment(
    assignmentId: string,
    textContent: string,
    file?: File | null
  ): Promise<ServiceResponse<boolean>> {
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
          fileUrl: file ? file.name : undefined,
        };
      }
      return createServiceResponse(true);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;
      if (!userId) {
        return createServiceResponse(false, 'User not authenticated', true);
      }

      let filePath: string | null = null;
      let fileName: string | null = null;

      if (file) {
        const maxBytes = 20 * 1024 * 1024;
        if (file.size > maxBytes) {
          return createServiceResponse(false, 'File exceeds 20 MB limit.', true);
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        filePath = `${userId}/${assignmentId}/${Date.now()}-${safeName}`;
        fileName = file.name;

        const { error: uploadErr } = await supabase.storage
          .from('assignment-submissions')
          .upload(filePath, file, { upsert: true });

        if (uploadErr) {
          return createServiceResponse(false, `File upload failed: ${uploadErr.message}`, true);
        }
      }

      const { error } = await supabase.from('assignment_submissions').upsert(
        {
          assignment_id: assignmentId,
          user_id: userId,
          content: textContent,
          file_url: filePath,
          file_name: fileName,
          status: 'submitted',
          submitted_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,assignment_id' }
      );

      if (error) {
        return createServiceResponse(false, error.message, true);
      }

      const { data: assignRow } = await supabase
        .from('assignments')
        .select('course_id, title')
        .eq('id', assignmentId)
        .maybeSingle();

      await supabase.from('student_activity').insert({
        user_id: userId,
        course_id: assignRow?.course_id || null,
        activity_type: 'assignment_submitted',
        title: `Submitted: ${assignRow?.title || 'Assignment'}`,
        duration_minutes: 30,
      });

      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to submit assignment', true);
    }
  },

  async getCodingProblems(): Promise<ServiceResponse<CodingProblem[]>> {
    if (isMockMode) {
      return createServiceResponse(Object.values(mockCodingProblems));
    }
    try {
      const { data, error } = await supabase
        .from('coding_problems')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) return createServiceResponse([], error.message, true);
      const mapped: CodingProblem[] = (data || []).map((p: any) => ({
        id: p.id,
        title: p.title,
        courseId: p.course_id,
        difficulty: p.difficulty || 'Medium',
        topicTag: p.topic_tag || 'Algorithms',
        descriptionMarkdown: p.description_markdown,
        constraints: Array.isArray(p.constraints) ? p.constraints : [],
        starterCode: p.starter_code || {},
        testCases: Array.isArray(p.test_cases) ? p.test_cases : [],
      }));
      return createServiceResponse(mapped, null, true);
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },

  async getCodingProblemById(problemId: string): Promise<ServiceResponse<CodingProblem>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      const problem = mockCodingProblems[problemId] || mockCodingProblems['problem-gd-01'];
      return createServiceResponse(problem);
    }

    try {
      const { data, error } = await supabase
        .from('coding_problems')
        .select('*')
        .eq('id', problemId)
        .maybeSingle();

      if (error || !data) {
        // If navigating to '/coding/problem-gd-01', try fetching the first available problem
        const { data: listData, error: listErr } = await supabase
          .from('coding_problems')
          .select('*')
          .limit(1)
          .maybeSingle();
        if (listErr || !listData) {
          return createServiceResponse<CodingProblem>(null as any, error?.message || 'Coding problem not found in database', true);
        }
        return createServiceResponse({
          id: listData.id,
          title: listData.title,
          courseId: listData.course_id,
          difficulty: listData.difficulty || 'Medium',
          topicTag: listData.topic_tag || 'Algorithms',
          descriptionMarkdown: listData.description_markdown,
          constraints: Array.isArray(listData.constraints) ? listData.constraints : [],
          starterCode: listData.starter_code || {},
          testCases: Array.isArray(listData.test_cases) ? listData.test_cases : [],
        }, null, true);
      }

      return createServiceResponse({
        id: data.id,
        title: data.title,
        courseId: data.course_id,
        difficulty: data.difficulty || 'Medium',
        topicTag: data.topic_tag || 'Algorithms',
        descriptionMarkdown: data.description_markdown,
        constraints: Array.isArray(data.constraints) ? data.constraints : [],
        starterCode: data.starter_code || {},
        testCases: Array.isArray(data.test_cases) ? data.test_cases : [],
      }, null, true);
    } catch (err: any) {
      return createServiceResponse<CodingProblem>(null as any, err.message || 'Error loading coding problem', true);
    }
  },

  async getCodingSubmissions(problemId: string): Promise<ServiceResponse<CodingSubmission[]>> {
    if (isMockMode) return createServiceResponse([]);
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse([], null, true);
      const { data, error } = await supabase
        .from('coding_submissions')
        .select('*')
        .eq('problem_id', problemId)
        .eq('user_id', authData.user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) return createServiceResponse([], error.message, true);
      return createServiceResponse(
        (data || []).map((s: any) => ({
          id: s.id,
          problemId: s.problem_id,
          language: s.language,
          sourceCode: s.source_code,
          passedCount: s.passed_count,
          totalCount: s.total_count,
          isSuccess: s.is_success,
          stdout: s.stdout || '',
          stderr: s.stderr || '',
          createdAt: s.created_at,
        })),
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },

  async runCode(
    problemId: string,
    language: string,
    userCode: string,
    testCases: TestCase[] = []
  ): Promise<ServiceResponse<CodeExecutionResult>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 300));
      return createServiceResponse({
        passedCount: 0,
        totalCount: testCases.length,
        stdout: '',
        stderr:
          'Mock mode active: Code execution requires the Python backend with an external sandbox provider ' +
          '(CODE_EXECUTION_PROVIDER=piston or judge0) configured.',
        isSuccess: false,
        isConfigBlocker: true,
      }, 'Code execution sandbox is disabled in mock mode.');
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        return createServiceResponse<CodeExecutionResult>(null, 'Please sign in to execute code.', true);
      }

      const response = await fetch(`${ragServiceUrl}/api/code/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          problem_id: problemId,
          language,
          source_code: userCode,
          test_cases: testCases,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (response.status === 503) {
        const msg = payload?.detail || 'External code execution sandbox is not configured.';
        return createServiceResponse<CodeExecutionResult>(
          {
            passedCount: 0,
            totalCount: testCases.length,
            stdout: '',
            stderr: msg,
            isSuccess: false,
            isConfigBlocker: true,
          },
          msg,
          true
        );
      }

      if (!response.ok) {
        return createServiceResponse<CodeExecutionResult>(
          null,
          payload?.detail || `Code execution service returned HTTP ${response.status}`,
          true
        );
      }

      const result: CodeExecutionResult = {
        passedCount: payload.passedCount ?? 0,
        totalCount: payload.totalCount ?? testCases.length,
        stdout: payload.stdout || '',
        stderr: payload.stderr || '',
        isSuccess: Boolean(payload.isSuccess),
      };

      const userId = sessionData.session?.user?.id;
      if (userId) {
        await supabase.from('coding_submissions').insert({
          problem_id: problemId,
          user_id: userId,
          language,
          source_code: userCode,
          passed_count: result.passedCount,
          total_count: result.totalCount,
          is_success: result.isSuccess,
          stdout: result.stdout,
          stderr: result.stderr,
        });
      }

      return createServiceResponse(result, null, true);
    } catch (err: any) {
      const msg = `Code execution service unreachable (${ragServiceUrl}). ${err?.message || ''}`.trim();
      return createServiceResponse<CodeExecutionResult>(
        {
          passedCount: 0,
          totalCount: testCases.length,
          stdout: '',
          stderr: msg,
          isSuccess: false,
          isConfigBlocker: true,
        },
        msg,
        true
      );
    }
  },
};
