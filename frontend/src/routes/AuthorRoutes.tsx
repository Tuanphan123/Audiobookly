import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthorRoute } from '../components/routes/ProtectedRoute';
import AuthorLayout from '../layouts/AuthorLayout';
import AuthorDashboard from '../pages/author/AuthorDashboard';
import AuthorBooks from '../pages/author/AuthorBooks';
import CreateBook from '../pages/author/CreateBook';
import AuthorRevenue from '../pages/author/AuthorRevenue';
import AuthorProfile from '../pages/author/AuthorProfile';
import EditBook from '../pages/author/EditBook';
import AuthorAudiobookDetail from '../pages/author/AuthorAudiobookDetail'; 
const AuthorRoutes = () => {
  return (
    <AuthorRoute>
      <Routes>
        <Route element={<AuthorLayout />}>
          <Route path="/" element={<Navigate to="/author/dashboard" replace />} />
          <Route path="/dashboard" element={<AuthorDashboard />} />
          <Route path="/books" element={<AuthorBooks />} />
          <Route path="/books/create" element={<CreateBook />} />
          <Route path="/books/edit/:id" element={<EditBook />} />
          <Route path="/books/detail/:id" element={<AuthorAudiobookDetail />} />
          <Route path="/revenue" element={<AuthorRevenue />} />
          <Route path="/profile" element={<AuthorProfile />} />
        </Route>
      </Routes>
    </AuthorRoute>
  );
};

export default AuthorRoutes;