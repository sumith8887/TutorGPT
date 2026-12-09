import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CourseProvider } from './contexts/CourseContext';
import { TutorProvider } from './contexts/TutorContext';
import { AppRoutes } from './routes/AppRoutes';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CourseProvider>
          <TutorProvider>
            <AppRoutes />
          </TutorProvider>
        </CourseProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
