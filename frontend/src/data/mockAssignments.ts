import { Assignment, CodingProblem } from '../types';

export const mockAssignments: Assignment[] = [
  {
    id: 'assign-ml-01',
    courseId: 'course-ml-001',
    courseTitle: 'Machine Learning & Applications',
    title: 'Assignment 1: Gradient Descent Implementation',
    description: 'Implement vectorized Linear Regression with Gradient Descent from scratch in Python using NumPy.',
    dueDate: '2026-09-25T23:59:00Z',
    maxPoints: 100,
    status: 'Pending',
    instructions: [
      'Download dataset_housing.csv from course resources.',
      'Normalize input features using Z-score standardization.',
      'Implement cost history tracking array over 1000 iterations.',
      'Submit a single Jupyter Notebook or .py script.',
    ],
  },
  {
    id: 'assign-db-02',
    courseId: 'course-dbms-002',
    courseTitle: 'Database Management Systems',
    title: 'Assignment 2: Schema Normalization & SQL Queries',
    description: 'Given an unnormalized University dataset, convert it into 3NF and write SQL queries for complex joins.',
    dueDate: '2026-09-30T23:59:00Z',
    maxPoints: 50,
    status: 'Graded',
    instructions: [
      'Show candidate keys for each functional dependency.',
      'Provide DDL statements for normalized tables.',
      'Write SQL queries for questions 1 to 5.',
    ],
    submission: {
      id: 'sub-db-02',
      assignmentId: 'assign-db-02',
      studentId: 'student-001',
      submittedAt: '2026-09-02T14:30:00Z',
      textContent: 'Attached SQL file and schema decomposition PDF.',
      gradePoints: 48,
      feedback: 'Excellent work on BCNF decomposition! Minor error in query 4 join condition.',
    },
  },
];

export const mockCodingProblems: Record<string, CodingProblem> = {
  'problem-gd-01': {
    id: 'problem-gd-01',
    courseId: 'course-ml-001',
    title: 'Implement Linear Regression Gradient Step',
    difficulty: 'Medium',
    topicTag: 'Gradient Descent',
    descriptionMarkdown: `### Problem Description

Given vector $X$ of size $m \\times n$, target vector $y$ of size $m$, current parameter vector $\\theta$ of size $n$, and learning rate $\\alpha$, write a function \`gradient_step(X, y, theta, alpha)\` that returns updated parameters $\\theta$.

#### Mathematical Formula:
$$\\theta := \\theta - \\frac{\\alpha}{m} X^T (X \\theta - y)$$`,
    constraints: [
      '1 <= m <= 1000 (number of training samples)',
      '1 <= n <= 50 (number of features)',
      'Vectorized operations must be used (no explicit loops for sample summation).',
    ],
    starterCode: {
      python: `import numpy as np

def gradient_step(X: np.ndarray, y: np.ndarray, theta: np.ndarray, alpha: float) -> np.ndarray:
    # m = number of samples
    m = len(y)
    
    # TODO: Compute prediction errors
    # TODO: Compute gradient = (1/m) * X.T @ error
    # TODO: Update theta
    
    return theta
`,
      javascript: `function gradientStep(X, y, theta, alpha) {
    // Write your code here
    return theta;
}
`,
    },
    testCases: [
      {
        id: 'tc1',
        input: 'X = [[1, 1], [1, 2]], y = [2, 3], theta = [0, 0], alpha = 0.1',
        expectedOutput: '[0.25, 0.4]',
        isPublic: true,
      },
      {
        id: 'tc2',
        input: 'X = [[1, 3], [1, 4]], y = [5, 7], theta = [0.1, 0.2], alpha = 0.05',
        expectedOutput: '[0.28, 0.81]',
        isPublic: true,
      },
    ],
  },
};
