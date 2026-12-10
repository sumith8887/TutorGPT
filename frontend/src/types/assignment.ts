export type SubmissionStatus = 'Pending' | 'Submitted' | 'Graded' | 'Overdue';

export interface Assignment {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  description: string;
  dueDate: string;
  maxPoints: number;
  instructions: string[];
  status: SubmissionStatus;
  type?: 'coding' | 'written' | 'quiz';
  submission?: AssignmentSubmission;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  fileUrl?: string;
  textContent?: string;
  gradePoints?: number;
  feedback?: string;
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isPublic: boolean;
}

export interface CodingProblem {
  id: string;
  title: string;
  courseId: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topicTag: string;
  descriptionMarkdown: string;
  constraints: string[];
  starterCode: Record<string, string>; // language -> code template
  testCases: TestCase[];
}

export interface CodingSubmission {
  id: string;
  problemId: string;
  language: string;
  sourceCode: string;
  passedCount: number;
  totalCount: number;
  isSuccess: boolean;
  stdout: string;
  stderr: string;
  createdAt: string;
}
