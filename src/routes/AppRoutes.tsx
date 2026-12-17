import { Routes, Route } from 'react-router-dom'
import LoginPage from '../pages/Login'
import ProtectedRoute from './ProtectedRoutes'
import CustomerDashboard from '../pages/dashboard/customer/CustomerDashboard'
import Settings from '../pages/dashboard/team_lead_dashboard/settings/Settings'
import DashboardPage from '../pages/dashboard/team_lead_dashboard/dashboard/DashboardPage'
import InboxPage from '../pages/dashboard/team_lead_dashboard/inbox/Inbox'
import KnowledgebasePage from '../pages/dashboard/team_lead_dashboard/knowledge_base/Knowledgebase'
import WorkspaceLayout from '../pages/dashboard/team_lead_dashboard/WorkspaceLayout'
import SLAMonitor from '../pages/dashboard/team_lead_dashboard/slamonitering/SLAMonitor'
import AIquality from '../pages/dashboard/team_lead_dashboard/aiquality/AIquality'
import TenantManagement from '../pages/dashboard/team_lead_dashboard/Tenant management/tenantmanagement'
import Users from '../pages/dashboard/team_lead_dashboard/Users/users'
import Teams from '../pages/dashboard/team_lead_dashboard/Teams/teams'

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

      {/* Shared Fixed Sidebar & Navbar Layout for Staff Pages */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={[
              'AGENT',
              'TEAM_LEAD',
              'TENANT_ADMIN',
              'PLATFORM_ADMIN'
            ]}
          >
            <WorkspaceLayout />
          </ProtectedRoute>
        }
      >
        <Route path='/dashboard' element={<DashboardPage />} />
        <Route path='/inbox' element={<InboxPage />} />
        <Route path='/knowledge_base' element={<KnowledgebasePage />} />
        <Route path='/settings' element={<Settings />} />
        <Route path='/sla_monitoring' element={<SLAMonitor />} />
        <Route path='/ai_quality' element={<AIquality />} />
        <Route path='/tenant_management' element={<TenantManagement />} />
        <Route path='/users' element={<Users />} />
        <Route path='/teams' element={<Teams />} />
      </Route>
    </Routes>
  )
}

export default AppRoutes
