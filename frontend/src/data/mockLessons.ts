import { Lesson } from '../types';

export const mockLessons: Record<string, Lesson> = {
  'les-ml-201': {
    id: 'les-ml-201',
    courseId: 'course-ml-001',
    moduleId: 'mod-ml-2',
    title: 'Linear Regression Principles',
    description: 'Learn how to model linear relationships between input variables and target variables using Mean Squared Error loss.',
    orderNumber: 1,
    type: 'video',
    completed: true,
    video: {
      youtubeId: 'aircAruvnKk', // 3Blue1Brown Neural Networks / Regression concepts or placeholder
      durationSeconds: 1500,
      videoUrl: 'https://www.youtube.com/watch?v=aircAruvnKk',
    },
    note: {
      contentMarkdown: `# Linear Regression Fundamentals

Linear regression models the relationship between a dependent scalar variable $Y$ and one or more explanatory variables denoted $X$.

## Hypothesis Function
$$h_\\theta(x) = \\theta_0 + \\theta_1 x_1 + \\theta_2 x_2 + \\dots + \\theta_n x_n = \\theta^T X$$

## Cost Function (Mean Squared Error)
$$J(\\theta) = \\frac{1}{2m} \\sum_{i=1}^{m} (h_\\theta(x^{(i)}) - y^{(i)})^2$$

Key Takeaways:
- Goal is to minimize cost function $J(\\theta)$.
- Analytical solution uses Normal Equation: $\\theta = (X^T X)^{-1} X^T y$.
- Iterative solution uses Gradient Descent.`,
      keyConcepts: ['Hypothesis Function', 'Mean Squared Error', 'Cost Function', 'Normal Equation'],
      readingTimeMinutes: 8,
    },
    transcript: {
      lessonId: 'les-ml-201',
      language: 'en',
      segments: [
        { startTime: 0, endTime: 45, text: 'Welcome to Lecture 5 on Linear Regression. Today we start modeling continuous outcome variables.' },
        { startTime: 46, endTime: 120, text: 'In supervised learning, when target labels are continuous values, regression models are appropriate.' },
        { startTime: 121, endTime: 240, text: 'Let us define our hypothesis equation theta zero plus theta one times X.' },
        { startTime: 241, endTime: 400, text: 'We measure error using Mean Squared Error, which squares the distance between predicted and actual values.' },
      ],
    },
  },
  'les-ml-202': {
    id: 'les-ml-202',
    courseId: 'course-ml-001',
    moduleId: 'mod-ml-2',
    title: 'Gradient Descent Optimization',
    description: 'Step-by-step mathematical formulation of Gradient Descent, learning rate tuning, and convergence checks.',
    orderNumber: 2,
    type: 'video',
    completed: false,
    video: {
      youtubeId: 'sDv4f4s2SB8',
      durationSeconds: 1800,
      videoUrl: 'https://www.youtube.com/watch?v=sDv4f4s2SB8',
    },
    note: {
      contentMarkdown: `# Gradient Descent Optimization

Gradient descent is a first-order iterative optimization algorithm for finding a local minimum of a differentiable function.

## Update Rule
$$\\theta_j := \\theta_j - \\alpha \\frac{\\partial}{\\partial \\theta_j} J(\\theta)$$

Where:
- $\\alpha$ is the learning rate (step size).
- $\\frac{\\partial}{\\partial \\theta_j} J(\\theta)$ is the partial derivative of cost function.`,
      keyConcepts: ['Learning Rate Alpha', 'Partial Derivatives', 'Convergence', 'Batch vs Stochastic GD'],
      readingTimeMinutes: 12,
    },
    transcript: {
      lessonId: 'les-ml-202',
      language: 'en',
      segments: [
        { startTime: 0, endTime: 30, text: 'In this video we explore how to optimize parameters theta using gradient descent.' },
        { startTime: 31, endTime: 90, text: 'The learning rate alpha determines how large a step we take downhill along the cost curve.' },
      ],
    },
  },
};
