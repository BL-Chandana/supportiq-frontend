import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LoginPage from '../pages/Login'
import DashBoard from '../pages/dashboard/DashBoard'
import ProtectedRoute from './ProtectedRoutes'

const AppRoutes = () => {
  return (
    <Routes>
      <Route path='/login' element={<LoginPage />} />

      {/* Add other routes here */}
      <Route path='/' element={<LoginPage />} />

      <Route
        path='/dashboard'
        element={
          <ProtectedRoute
            allowedRoles={[
              'CUSTOMER',
              'AGENT',
              'TEAM_LEAD',
              'TENANT_ADMIN',
              'PLATFORM_ADMIN'
            ]}
          >
            <DashBoard />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default AppRoutes
