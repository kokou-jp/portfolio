import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { usePageTracking } from '@/hooks/use-page-tracking'
import { AuthProvider } from '@/hooks/use-auth'
import { ToastProvider } from '@/hooks/use-toast'
import PublicLayout from '@/layouts/PublicLayout'
import AdminLayout from '@/layouts/AdminLayout'
import HomePage from '@/pages/HomePage'
import AdminRoute from '@/components/AdminRoute'
import NotFoundPage from '@/pages/NotFoundPage'

// Chargement différé des routes secondaires : le bundle initial ne contient
// que l'accueil et le shell public, ce qui réduit fortement le temps de
// téléchargement et d'hydratation sur la première visite.
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage'))
const ProjectDetailPage = lazy(() => import('@/pages/ProjectDetailPage'))
const ArticlesPage = lazy(() => import('@/pages/ArticlesPage'))
const ArticleDetailPage = lazy(() => import('@/pages/ArticleDetailPage'))
const ContactPage = lazy(() => import('@/pages/ContactPage'))
const MediaPage = lazy(() => import('@/pages/MediaPage'))
const MediaDetailPage = lazy(() => import('@/pages/MediaDetailPage'))
const CertificationsPage = lazy(() => import('@/pages/CertificationsPage'))
const CertificationDetailPage = lazy(() => import('@/pages/CertificationDetailPage'))
const EducationsPage = lazy(() => import('@/pages/EducationsPage'))
const EducationDetailPage = lazy(() => import('@/pages/EducationDetailPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'))

const DashboardPage = lazy(() => import('@/pages/admin/DashboardPage'))
const ProjectsAdminPage = lazy(() => import('@/pages/admin/ProjectsAdminPage'))
const ProjectDetailAdminPage = lazy(() => import('@/pages/admin/ProjectDetailAdminPage'))
const PostsAdminPage = lazy(() => import('@/pages/admin/PostsAdminPage'))
const PostDetailAdminPage = lazy(() => import('@/pages/admin/PostDetailAdminPage'))
const SkillsAdminPage = lazy(() => import('@/pages/admin/SkillsAdminPage'))
const SkillDetailAdminPage = lazy(() => import('@/pages/admin/SkillDetailAdminPage'))
const ExperiencesAdminPage = lazy(() => import('@/pages/admin/ExperiencesAdminPage'))
const ExperienceDetailAdminPage = lazy(() => import('@/pages/admin/ExperienceDetailAdminPage'))
const EducationsAdminPage = lazy(() => import('@/pages/admin/EducationsAdminPage'))
const EducationDetailAdminPage = lazy(() => import('@/pages/admin/EducationDetailAdminPage'))
const CertificationsAdminPage = lazy(() => import('@/pages/admin/CertificationsAdminPage'))
const CertificationDetailAdminPage = lazy(() => import('@/pages/admin/CertificationDetailAdminPage'))
const MessagesAdminPage = lazy(() => import('@/pages/admin/MessagesAdminPage'))
const MessageDetailPage = lazy(() => import('@/pages/admin/MessageDetailPage'))
const MediaAdminPage = lazy(() => import('@/pages/admin/MediaAdminPage'))
const CvAdminPage = lazy(() => import('@/pages/admin/CvAdminPage'))
const ProfileAdminPage = lazy(() => import('@/pages/admin/ProfileAdminPage'))
const SettingsAdminPage = lazy(() => import('@/pages/admin/SettingsAdminPage'))

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
        role="status"
        aria-label="Chargement"
      />
    </div>
  )
}

function App() {
  usePageTracking()

  return (
    <ToastProvider>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:slug" element={<ProjectDetailPage />} />
              <Route path="/articles" element={<ArticlesPage />} />
              <Route path="/articles/:slug" element={<ArticleDetailPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/media" element={<MediaPage />} />
              <Route path="/media/:id" element={<MediaDetailPage />} />
              <Route path="/certifications" element={<CertificationsPage />} />
              <Route path="/certifications/:id" element={<CertificationDetailPage />} />
              <Route path="/educations" element={<EducationsPage />} />
              <Route path="/educations/:id" element={<EducationDetailPage />} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
              <Route path="/admin" element={<DashboardPage />} />
              <Route path="/admin/profile" element={<ProfileAdminPage />} />
              <Route path="/admin/projects" element={<ProjectsAdminPage />} />
              <Route path="/admin/projects/:id" element={<ProjectDetailAdminPage />} />
              <Route path="/admin/skills" element={<SkillsAdminPage />} />
              <Route path="/admin/skills/:id" element={<SkillDetailAdminPage />} />
              <Route path="/admin/experiences" element={<ExperiencesAdminPage />} />
              <Route path="/admin/experiences/:id" element={<ExperienceDetailAdminPage />} />
              <Route path="/admin/educations" element={<EducationsAdminPage />} />
              <Route path="/admin/educations/:id" element={<EducationDetailAdminPage />} />
              <Route path="/admin/certifications" element={<CertificationsAdminPage />} />
              <Route path="/admin/certifications/:id" element={<CertificationDetailAdminPage />} />
              <Route path="/admin/posts" element={<PostsAdminPage />} />
              <Route path="/admin/posts/:id" element={<PostDetailAdminPage />} />
              <Route path="/admin/messages" element={<MessagesAdminPage />} />
              <Route path="/admin/messages/:id" element={<MessageDetailPage />} />
              <Route path="/admin/media" element={<MediaAdminPage />} />
              <Route path="/admin/cv" element={<CvAdminPage />} />
              <Route path="/admin/settings" element={<SettingsAdminPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
