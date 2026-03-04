import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import CareersPage from './pages/CareersPage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import PrivacyPage from './pages/PrivacyPage'
import Terms from './pages/Terms'
import { ConfigProvider } from './contexts/ConfigContext'
import { AuthProvider } from './contexts/AuthContext'
import ProductsPage from './pages/ProductsPage.jsx'
import AuthPage from './pages/AuthPage'
import ProfilePage from './pages/ProfilePage'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import SubscriptionPage from './pages/SubscriptionPage.jsx'
import ServiceTrackingPage from './pages/ServiceTrackingPage.jsx'
import ServiceApplicationsPage from './pages/ServiceApplicationsPage.jsx'
import ServiceJobMatchesPage from './pages/ServiceJobMatchesPage.jsx'
import SupportPage from './pages/SupportPage.jsx'
import SupportTicketDetailPage from './pages/SupportTicketDetailPage.jsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: '/careers',
        element: <CareersPage />,
      },
      {
        path: '/about',
        element: <AboutPage />,
      },
      {
        path: '/contact',
        element: <ContactPage />,
      },
      {
        path: '/admin',
        element: <Navigate to="/admin/contacts" replace />,
      },
      {
        path: '/admin/:section',
        element: <AdminPage />,
      },
      {
        path: '/admin/:section/:userId',
        element: <AdminPage />,
      },
      {
        path: '/admin/:section/:userId/:detailTab',
        element: <AdminPage />,
      },
      {
        path: '/privacy',
        element: <PrivacyPage />,
      },
      {
        path: '/terms',
        element: <Terms />,
      },
      {
        path: '/products',
        element: <ProductsPage />,
      },
      {
        path: '/subscription',
        element: <SubscriptionPage />,
      },
      {
        path: '/auth',
        element: <Navigate to="/auth/sign-up" replace />,
      },
      {
        path: '/auth/:mode',
        element: <AuthPage />,
      },
      {
        path : '/profile',
        element : (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/services',
        element: (
          <ProtectedRoute>
            <ServiceTrackingPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/services/applications',
        element: (
          <ProtectedRoute>
            <ServiceApplicationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/services/job-matches',
        element: (
          <ProtectedRoute>
            <ServiceJobMatchesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/support',
        element: (
          <ProtectedRoute>
            <SupportPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/support/:ticketId',
        element: (
          <ProtectedRoute>
            <SupportTicketDetailPage />
          </ProtectedRoute>
        ),
      }
    ],
  },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ConfigProvider>
        <RouterProvider router={router} />
      </ConfigProvider>
    </AuthProvider>
  </StrictMode>,
)
