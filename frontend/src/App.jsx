import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetail from './pages/EventDetail';
import Checkout from './pages/Checkout';
import BookingHistory from './pages/BookingHistory';
import WaitlistPage from './pages/WaitlistPage';
import OrgDashboard from './pages/OrgDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <div className="min-h-screen flex flex-col relative">
      <Navbar />
      <main className="flex-grow w-full pb-12">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/events/:id" element={<EventDetail />} />
          
          <Route path="/checkout/:eventId" element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <Checkout />
            </ProtectedRoute>
          } />
          <Route path="/bookings" element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <BookingHistory />
            </ProtectedRoute>
          } />
          <Route path="/waitlist" element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <WaitlistPage />
            </ProtectedRoute>
          } />
          
          <Route path="/organiser" element={
            <ProtectedRoute allowedRoles={['ORGANISER']}>
              <OrgDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
        </Routes>
      </main>
    </div>
  );
}

export default App;
