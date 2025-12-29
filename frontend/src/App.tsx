import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UserProvider } from './contexts/UserContext';
import { AudioPlayerProvider } from './contexts/AudioPlayerContext';
import ImpersonationBanner from './components/admin/ImpersonationBanner';
import MiniPlayer from './components/customer/MiniPlayer';
import { NotificationProvider } from './contexts/NotificationContext';

import AuthorRoutes from './routes/AuthorRoutes';
import AdminRoutes from './routes/AdminRoutes';
import AuthRoutes from './routes/AuthRoutes';
import ManagerRoutes from './routes/ManagerRoutes';
import CustomerRoutes from './routes/CustomerRoutes';

function App() {
  return (
    <UserProvider>
      <AudioPlayerProvider>
        <NotificationProvider>
          <BrowserRouter>
            <ImpersonationBanner />
            <Routes>
              {/* Auth Routes - MUST BE FIRST */}
              <Route path="/auth/*" element={<AuthRoutes />} />

              {/* Admin Routes */}
              <Route path="/admin/*" element={<AdminRoutes />} />

              {/* Manager Routes */}
              <Route path="/manager/*" element={<ManagerRoutes />} />

              {/* Author Routes - FIX: Chỉ cần 1 route */}
              <Route path="/author/*" element={<AuthorRoutes />} />

              {/* Customer Routes - CATCH ALL REMAINING */}
              <Route path="/*" element={<CustomerRoutes />} />
            </Routes>

            <MiniPlayer />
          </BrowserRouter>
        </NotificationProvider>
      </AudioPlayerProvider>
    </UserProvider>
  );
}

export default App;