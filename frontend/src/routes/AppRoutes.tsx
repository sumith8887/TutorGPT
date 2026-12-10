import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { StudentLayout } from '../components/layout/StudentLayout';
import { AdminLayout } from '../components/layout/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { AdminRoute } from './AdminRoute';

// Auth Pages
import { Login } from '../pages/auth/Login';
import { Register } from '../pages/auth/Register';
import { ForgotPassword } from '../pages/auth/ForgotPassword';
import { ResetPassword } from '../pages/auth/ResetPassword';

// Student Pages
import { Dashboard as StudentDashboard } from '../pages/student/Dashboard';
import { Courses as StudentCourses } from '../pages/student/Courses';
import { CourseDetails } from '../pages/student/CourseDetails';
import { VideoLesson } from '../pages/student/VideoLesson';
import { Notes } from '../pages/student/Notes';
import { Quiz } from '../pages/student/Quiz';
import { CodingPractice } from '../pages/student/CodingPractice';
import { Assignments } from '../pages/student/Assignments';
import { AssignmentDetails } from '../pages/student/AssignmentDetails';
import { Progress } from '../pages/student/Progress';
import { Resources } from '../pages/student/Resources';
import { Tutor } from '../pages/student/Tutor';
import { Settings } from '../pages/student/Settings';

// Admin Pages
import { Dashboard as AdminDashboard } from '../pages/admin/Dashboard';
import { Courses as AdminCourses } from '../pages/admin/Courses';
import { CreateCourse } from '../pages/admin/CreateCourse';
import { EditCourse } from '../pages/admin/EditCourse';
import { ImportCourse } from '../pages/admin/ImportCourse';
import { Students } from '../pages/admin/Students';
import { Analytics } from '../pages/admin/Analytics';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected Student Portal Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<StudentLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<StudentDashboard />} />
          <Route path="/courses" element={<StudentCourses />} />
          <Route path="/courses/:courseId" element={<CourseDetails />} />
          <Route path="/courses/:courseId/lesson/:lessonId" element={<VideoLesson />} />
          <Route path="/notes/:lessonId" element={<Notes />} />
          <Route path="/quiz/:quizId" element={<Quiz />} />
          <Route path="/coding/:problemId" element={<CodingPractice />} />
          <Route path="/assignments" element={<Assignments />} />
          <Route path="/assignments/:assignmentId" element={<AssignmentDetails />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/tutor" element={<Tutor />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      {/* Protected Admin Portal Routes */}
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/courses" element={<AdminCourses />} />
          <Route path="/admin/courses/create" element={<CreateCourse />} />
          <Route path="/admin/courses/:courseId/edit" element={<EditCourse />} />
          <Route path="/admin/courses/import" element={<ImportCourse />} />
          <Route path="/admin/students" element={<Students />} />
          <Route path="/admin/analytics" element={<Analytics />} />
        </Route>
      </Route>

      {/* Catch All Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};
