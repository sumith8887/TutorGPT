-- TutorGPT Seed Data: NPTEL & SWAYAM Courses, Lessons, Transcripts, Quizzes, Assignments, and Resources
-- File: supabase/seed/seed.sql

-- Clear existing sample data (in dependent order)
TRUNCATE TABLE public.tutor_messages CASCADE;
TRUNCATE TABLE public.tutor_conversations CASCADE;
TRUNCATE TABLE public.assignment_submissions CASCADE;
TRUNCATE TABLE public.assignments CASCADE;
TRUNCATE TABLE public.quiz_attempts CASCADE;
TRUNCATE TABLE public.quiz_questions CASCADE;
TRUNCATE TABLE public.quizzes CASCADE;
TRUNCATE TABLE public.lesson_progress CASCADE;
TRUNCATE TABLE public.enrollments CASCADE;
TRUNCATE TABLE public.lessons CASCADE;
TRUNCATE TABLE public.modules CASCADE;
TRUNCATE TABLE public.resources CASCADE;
TRUNCATE TABLE public.courses CASCADE;

-- Fixed UUIDs for cross-referencing
DO $$
DECLARE
    course1_id UUID := '11111111-1111-1111-1111-111111111111';
    course2_id UUID := '22222222-2222-2222-2222-222222222222';
    course3_id UUID := '33333333-3333-3333-3333-333333333333';
    
    mod1_id UUID := 'a1111111-1111-1111-1111-111111111111';
    mod2_id UUID := 'a2222222-2222-2222-2222-222222222222';
    mod3_id UUID := 'a3333333-3333-3333-3333-333333333333';

    les1_id UUID := 'b1111111-1111-1111-1111-111111111111';
    les2_id UUID := 'b2222222-2222-2222-2222-222222222222';
    les3_id UUID := 'b3333333-3333-3333-3333-333333333333';

    quiz1_id UUID := 'c1111111-1111-1111-1111-111111111111';
    quiz2_id UUID := 'c2222222-2222-2222-2222-222222222222';
BEGIN

    -- 1. COURSES
    INSERT INTO public.courses (id, title, description, provider, category, level, duration_weeks, instructor_name, thumbnail_url, tags, is_published)
    VALUES
    (
        course1_id,
        'Machine Learning & Deep Learning Fundamentals',
        'Comprehensive NPTEL-style course covering mathematical foundations, regression, neural networks, backpropagation, and loss functions.',
        'NPTEL',
        'Artificial Intelligence',
        'Intermediate',
        12,
        'Prof. Andrew Ng & IIT Madras Faculty',
        'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800',
        ARRAY['Machine Learning', 'Python', 'Neural Networks', 'NPTEL'],
        TRUE
    ),
    (
        course2_id,
        'Database Management Systems & Relational Architecture',
        'SWAYAM certified core Computer Science course exploring relational algebra, SQL queries, normalization, transactions, and indexing.',
        'SWAYAM',
        'Core Computer Science',
        'Beginner',
        8,
        'Prof. S. Sudarshan (IIT Bombay)',
        'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&q=80&w=800',
        ARRAY['DBMS', 'SQL', 'Normalization', 'SWAYAM'],
        TRUE
    ),
    (
        course3_id,
        'Data Structures & Algorithms in C++',
        'Master core algorithmic problem solving, graph algorithms, dynamic programming, and complexity analysis.',
        'NPTEL',
        'Algorithms',
        'Advanced',
        12,
        'Prof. Madhavan Mukund (CMI)',
        'https://images.unsplash.com/photo-1516116211223-4c71418659c4?auto=format&fit=crop&q=80&w=800',
        ARRAY['Algorithms', 'C++', 'Data Structures', 'NPTEL'],
        TRUE
    );

    -- 2. MODULES
    INSERT INTO public.modules (id, course_id, title, description, order_index)
    VALUES
    (mod1_id, course1_id, 'Module 1: Linear Regression & Gradient Descent', 'Foundational mathematical formulation of regression and optimization algorithms.', 1),
    (mod2_id, course1_id, 'Module 2: Neural Networks & Backpropagation', 'Multi-layer perceptrons, forward propagation, activation functions, and gradient computation.', 2),
    (mod3_id, course2_id, 'Module 1: Relational Model & SQL Fundamentals', 'Introduction to tables, keys, relational algebra, and writing complex JOINs.', 1);

    -- 3. LESSONS (With detailed transcripts for RAG indexing)
    INSERT INTO public.lessons (id, module_id, title, description, video_url, duration_minutes, notes_markdown, transcript_text, order_index)
    VALUES
    (
        les1_id,
        mod1_id,
        'Introduction to Linear Regression & Cost Function',
        'Learn how to model continuous target variables using ordinary least squares and MSE cost function.',
        'https://www.youtube.com/watch?v=kHwlB_j7Hkc',
        25,
        '# Linear Regression & Cost Function Summary\n\nLinear regression predicts a continuous output $y$ from inputs $x$.\n\n### Model Hypothesis\n$$h_\\theta(x) = \\theta_0 + \\theta_1 x$$\n\n### Mean Squared Error (MSE)\n$$J(\\theta_0, \\theta_1) = \\frac{1}{2m} \\sum_{i=1}^m (h_\\theta(x^{(i)}) - y^{(i)})^2$$\n\nKey Goal: Minimize $J(\\theta)$ using Gradient Descent.',
        'Welcome to Lecture 1 of Machine Learning. Today we discuss Linear Regression. In supervised learning, our dataset consists of input features x and target labels y. Linear regression assumes a linear relationship between input and output. The hypothesis function is written as h_theta(x) = theta_0 + theta_1 * x. To evaluate how well our hypothesis fits the training data, we define the Cost Function J(theta), which computes the Mean Squared Error over all m samples.',
        1
    ),
    (
        les2_id,
        mod1_id,
        'Gradient Descent Optimization Algorithm',
        'Step-by-step derivation of update rules for gradient descent and tuning the learning rate alpha.',
        'https://www.youtube.com/watch?v=F6GSRDoB-Cg',
        30,
        '# Gradient Descent Optimization\n\nGradient descent is an iterative first-order optimization algorithm for finding a local minimum of a differentiable function.\n\n### Update Rule\n$$\\theta_j := \\theta_j - \\alpha \\frac{\\partial}{\\partial \\theta_j} J(\\theta_0, \\theta_1)$$\n\nWhere $\\alpha$ is the learning rate. If $\\alpha$ is too large, the algorithm can diverge.',
        'In this lecture, we derive the gradient descent update rule. Gradient descent iteratively adjusts theta in the direction of steepest decrease of the cost function J. The parameter alpha represents the step size or learning rate. If alpha is too small, convergence takes a very long time. If alpha is too large, gradient descent can overshoot the minimum and diverge.',
        2
    ),
    (
        les3_id,
        mod3_id,
        'SQL JOIN Operations & Relational Algebra',
        'Deep dive into INNER JOIN, LEFT OUTER JOIN, RIGHT OUTER JOIN, and FULL OUTER JOIN with practical PostgreSQL examples.',
        'https://www.youtube.com/watch?v=9yeOJ0ZMUYw',
        20,
        '# SQL JOINs Cheat Sheet\n\n- **INNER JOIN**: Returns records that have matching values in both tables.\n- **LEFT JOIN**: Returns all records from left table, and matched records from right table.\n- **RIGHT JOIN**: Returns all records from right table, and matched records from left table.',
        'Welcome back. Today we examine SQL JOINs. Relational database management systems connect normalized tables through primary and foreign keys. An INNER JOIN evaluates join predicates and returns matching rows. A LEFT JOIN ensures all tuples from the left relation are retained, filling missing right attributes with NULL.',
        1
    );

    -- 4. QUIZZES & QUESTIONS
    INSERT INTO public.quizzes (id, course_id, lesson_id, title, description, passing_score, time_limit_minutes)
    VALUES
    (
        quiz1_id,
        course1_id,
        les1_id,
        'Quiz 1: Regression & Cost Functions',
        'Test your understanding of linear regression hypothesis, loss calculation, and optimization.',
        80,
        15
    );

    INSERT INTO public.quiz_questions (quiz_id, question_text, options, correct_option_id, explanation, topic_tag, order_index)
    VALUES
    (
        quiz1_id,
        'What happens to the gradient descent algorithm if the learning rate alpha is set too large?',
        '[{"id": "opt1", "text": "It converges to the global minimum faster."}, {"id": "opt2", "text": "It can overshoot the minimum and fail to converge or diverge."}, {"id": "opt3", "text": "It gets stuck in a local minimum instantly."}, {"id": "opt4", "text": "The cost function value becomes exactly zero."}]'::jsonb,
        'opt2',
        'A very large learning rate alpha causes large steps that step across the minimum of the cost surface, leading to divergence or oscillation.',
        'Gradient Descent',
        1
    ),
    (
        quiz1_id,
        'Which of the following cost functions is standard for Linear Regression parameter estimation?',
        '[{"id": "opt1", "text": "Binary Cross-Entropy Loss"}, {"id": "opt2", "text": "Hinge Loss"}, {"id": "opt3", "text": "Mean Squared Error (MSE)"}, {"id": "opt4", "text": "Categorical Cross-Entropy"}]'::jsonb,
        'opt3',
        'Mean Squared Error (MSE) measures the average squared difference between estimated values and actual target values.',
        'Cost Functions',
        2
    );

    -- 5. ASSIGNMENTS
    INSERT INTO public.assignments (course_id, title, description, due_date, max_points, type)
    VALUES
    (
        course1_id,
        'Programming Assignment 1: Vectorized Linear Regression in Python',
        'Implement gradient descent for linear regression from scratch using NumPy without using high-level machine learning libraries.',
        NOW() + INTERVAL '14 days',
        100,
        'coding'
    ),
    (
        course2_id,
        'Assignment 1: Complex SQL Queries & Database Schema Design',
        'Write normalized SQL DDL scripts and execute complex multi-table queries using aggregation and subqueries.',
        NOW() + INTERVAL '10 days',
        100,
        'written'
    );

    -- 6. RESOURCES
    INSERT INTO public.resources (course_id, title, description, file_type, file_url, provider, file_size)
    VALUES
    (
        course1_id,
        'NPTEL Lecture 1-4 Slides: Mathematics of Machine Learning',
        'Downloadable PDF lecture slides covering vector calculus, matrix differentiation, and gradient derivations.',
        'PDF',
        'https://nptel.ac.in/courses/sample_ml_slides.pdf',
        'NPTEL',
        '3.2 MB'
    ),
    (
        course2_id,
        'SWAYAM DBMS Complete Lecture Notes & SQL Cheat Sheet',
        'Comprehensive notes on ER modelling, Boyce-Codd Normal Form (BCNF), and transaction isolation levels.',
        'PDF',
        'https://swayam.gov.in/courses/sample_dbms_notes.pdf',
        'SWAYAM',
        '2.8 MB'
    );

    -- 7. VIDEOS (1:1 metadata for lessons)
    INSERT INTO public.videos (lesson_id, youtube_id, video_url, duration_seconds, provider)
    VALUES
    (les1_id, 'kHwlB_j7Hkc', 'https://www.youtube.com/watch?v=kHwlB_j7Hkc', 1500, 'YouTube'),
    (les2_id, 'F6GSRDoB-Cg', 'https://www.youtube.com/watch?v=F6GSRDoB-Cg', 1800, 'YouTube'),
    (les3_id, '9yeOJ0ZMUYw', 'https://www.youtube.com/watch?v=9yeOJ0ZMUYw', 1200, 'YouTube')
    ON CONFLICT (lesson_id) DO NOTHING;

    -- 8. CODING PROBLEMS
    INSERT INTO public.coding_problems (id, course_id, lesson_id, title, difficulty, topic_tag, description_markdown, constraints, starter_code, test_cases)
    VALUES
    (
        'd1111111-1111-1111-1111-111111111111',
        course1_id,
        les2_id,
        'Implement Linear Regression Gradient Step',
        'Medium',
        'Gradient Descent',
        E'### Problem Description\n\nGiven matrix $X$ of size $m \\times n$, target vector $y$ of size $m$, current parameter vector $\\theta$ of size $n$, and learning rate $\\alpha$, write a function `gradient_step(X, y, theta, alpha)` that returns updated parameters $\\theta$.\n\n#### Mathematical Formula:\n$$\\theta := \\theta - \\frac{\\alpha}{m} X^T (X \\theta - y)$$',
        ARRAY['1 <= m <= 1000 (number of training samples)', '1 <= n <= 50 (number of features)', 'Vectorized operations should be used.'],
        '{"python": "import numpy as np\n\ndef gradient_step(X, y, theta, alpha):\n    X = np.array(X, dtype=float)\n    y = np.array(y, dtype=float)\n    theta = np.array(theta, dtype=float)\n    m = len(y)\n    # TODO: Compute prediction errors and gradient\n    return theta\n", "javascript": "function gradientStep(X, y, theta, alpha) {\n    // Write your code here\n    return theta;\n}\n"}'::jsonb,
        '[{"id": "tc1", "input": "X = [[1, 1], [1, 2]], y = [2, 3], theta = [0, 0], alpha = 0.1", "expectedOutput": "[0.25, 0.4]", "isPublic": true}, {"id": "tc2", "input": "X = [[1, 3], [1, 4]], y = [5, 7], theta = [0.1, 0.2], alpha = 0.05", "expectedOutput": "[0.28, 0.81]", "isPublic": true}]'::jsonb
    )
    ON CONFLICT (id) DO NOTHING;

END $$;
