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

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/events/:eventId" element={<EventDetail />} />
      <Route path="/sign-in" element={<CustomerLogin />} />
      <Route path="/register" element={<CustomerRegistration />} />
      <Route path="/my-bookings" element={<MyBookings />} />
      <Route path="/profile" element={<CustomerProfile />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/bookings" element={<AdminBookingOperations />} />
      <Route path="/admin/seats" element={<AdminSeatExplorer />} />
      <Route path="/admin/settings" element={<AdminProfileSettings />} />
      <Route path="/admin/events/new" element={<AdminPublishEvent />} />
      <Route path="/admin/events" element={<AdminEventManagement />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRouter
