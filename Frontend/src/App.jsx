import { useEffect } from 'react';
import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/AdminDashboard';
import ManageExpos from './pages/ManageExpos';
import ExhibitorApprovals from './pages/ExhibitorApprovals';
import ScheduleManagement from './pages/ScheduleManagement';
import Home from './pages/Home';
import Expos from './pages/Expos';
import ExpoDetails from './pages/ExpoDetails';
import Exhibitors from './pages/Exhibitors';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import ProtectedRoute from './components/ProtectedRoute';
import ExhibitorLayout from './layouts/ExhibitorLayout';
import ExhibitorDashboard from './pages/ExhibitorDashboard';
import CompanyProfile from './pages/CompanyProfile';
import BoothManagement from './pages/BoothManagement';
import Messages from './pages/Messages';
import Feedback from './pages/Feedback';
import Privacy from './pages/Privacy';
import AttendeeLayout from './layouts/AttendeeLayout';
import AttendeePasses from './pages/AttendeePasses';
import AttendeeSchedule from './pages/AttendeeSchedule';
import AttendeeFloorMap from './pages/AttendeeFloorMap';



// Public Layout component jo sirf un pages par Navbar dikhayega
const PublicLayout = ({ showNav = true }) => {
  const { pathname } = useLocation();

  // New page → start at the top (else a footer link opens the next page at the bottom)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <>
      {showNav && <Navbar />}
      <main>
        <Outlet />
      </main>
    </>
  );
};

function App() {
  return (
    <div className="min-h-screen bg-background text-textMain font-sans">
      <Routes>
        {/* Sign-in pages: no navbar (logo + "Back to home" link instead) */}
        <Route element={<PublicLayout showNav={false} />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Public Routes with Navbar */}
        <Route element={<PublicLayout />}>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/" element={<Home />} />
          <Route path="/expos" element={<Expos />} />
          <Route path="/exhibitors" element={<Exhibitors />} />
          <Route path="/expos/:id" element={<ExpoDetails />} />
          <Route path="/privacy" element={<Privacy />} />

        </Route>

        <Route
  path="/exhibitor"
  element={
    <ProtectedRoute allowedRoles={['exhibitor']}>
      <ExhibitorLayout />
    </ProtectedRoute>
  }
>
  <Route index element={<ExhibitorDashboard />} />
  <Route path="profile" element={<CompanyProfile />} />
  <Route path="booths" element={<BoothManagement />} />
  <Route path="messages" element={<Messages />} />
  <Route path="feedback" element={<Feedback />} />
  </Route>

        {/* Attendee Routes (protected, attendee role) */}
        <Route
          path="/attendee"
          element={
            <ProtectedRoute allowedRoles={['attendee']}>
              <AttendeeLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AttendeePasses />} />
          <Route path="schedule" element={<AttendeeSchedule />} />
          <Route path="floor-map" element={<AttendeeFloorMap />} />
          <Route path="messages" element={<Messages />} />
          <Route path="feedback" element={<Feedback />} />
        </Route>


        {/* Admin Routes WITHOUT Navbar */}
        <Route path="/admin"element={
    <ProtectedRoute allowedRoles={['admin']}>
      <AdminLayout />
    </ProtectedRoute>
  }
>
          <Route index element={<AdminDashboard />} />
          <Route path="expos" element={<ManageExpos />} />
          <Route path="exhibitors" element={<ExhibitorApprovals />} />
          <Route path="schedule" element={<ScheduleManagement />} />
          <Route path="messages" element={<Messages />} />
        </Route>
        

        {/* 404 Fallback */}
        <Route path="*" element={<div className="pt-24 px-8 text-center text-2xl font-bold">404 - Page Not Found</div>} />
      </Routes>
    </div>
  );
}

export default App;