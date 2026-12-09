import { Routes, Route } from 'react-router-dom'
import LoginPage from '../pages/Login'
import ProtectedRoute from './ProtectedRoutes'
import DashboardPage from '../pages/dashboard/DashboardPage'
import CustomerDashboard from '../pages/dashboard/customer/CustomerDashboard'
import InboxPage from '../pages/Inbox'
import KnowledgebasePage from '../pages/Knowledgebase'

const AppRoutes = () => {
  return (
    <Routes>
      <Route path='/login' element={<LoginPage />} />
      

      <Route path='/' element={<LoginPage />} />

      <Route
        path='/customer-dashboard'
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CustomerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path='/dashboard'
        element={
          <ProtectedRoute
            allowedRoles={[
              'AGENT',
              'TEAM_LEAD',
              'TENANT_ADMIN',
              'PLATFORM_ADMIN'
            ]}
          >
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path='/inbox'
        element={
          <ProtectedRoute
            allowedRoles={[
              'AGENT',
              'TEAM_LEAD',
              'TENANT_ADMIN',
              'PLATFORM_ADMIN'
            ]}
          >
            <InboxPage />
          </ProtectedRoute>
        }
      />

      <Route
        path='/kb'
        element={
          <ProtectedRoute
            allowedRoles={[
              'AGENT',
              'TEAM_LEAD',
              'TENANT_ADMIN',
              'PLATFORM_ADMIN'
            ]}
          >
            <KnowledgebasePage />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default AppRoutes
