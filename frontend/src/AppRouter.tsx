import { Navigate, Route, Routes } from 'react-router-dom'
import App from './App'
import EventDetail from './EventDetail'
import CustomerLogin from './CustomerLogin'
import CustomerRegistration from './CustomerRegistration'
import MyBookings from './MyBookings'
import CustomerProfile from './CustomerProfile'
import AdminDashboard from './AdminDashboard'
import AdminEventManagement from './AdminEventManagement'
import AdminPublishEvent from './AdminPublishEvent'
import AdminBookingOperations from './AdminBookingOperations'
import AdminSeatExplorer from './AdminSeatExplorer'
import AdminProfileSettings from './AdminProfileSettings'
import ProtectedRoute from './auth/ProtectedRoute'

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/events/:eventId" element={<EventDetail />} />
      <Route path="/sign-in" element={<CustomerLogin />} />
      <Route path="/register" element={<CustomerRegistration />} />
      <Route element={<ProtectedRoute role="CUSTOMER" />}>
        <Route path="/my-bookings" element={<MyBookings />} />
      </Route>
      <Route path="/profile" element={<CustomerProfile />} />
      <Route path="/admin" element={<ProtectedRoute role="ADMIN" />}>
        <Route index element={<AdminDashboard />} />
        <Route path="bookings" element={<AdminBookingOperations />} />
        <Route path="seats" element={<AdminSeatExplorer />} />
        <Route path="settings" element={<AdminProfileSettings />} />
        <Route path="events/new" element={<AdminPublishEvent />} />
        <Route path="events" element={<AdminEventManagement />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRouter
