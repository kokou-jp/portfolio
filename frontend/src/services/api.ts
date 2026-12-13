import { api } from '@/lib/api';
import type {
  ApiResponse,
  PaginatedResponse,
  Profile,
  SocialLink,
  Project,
  Category,
  Skill,
  Experience,
  Education,
  Certification,
  Post,
  PostCategory,
  Message,
  MessageReply,
  GmailStatus,
  NotificationResult,
  NotificationData,
  SearchResults,
  CvFile,
  User,
  LoginResponse,
  DashboardStats,
  VisitData,
  PopularItem,
} from '@/types';

// ==========================================
// Auth Services
// ==========================================

export const authService = {
  login: (email: string, password: string) =>
    api.post<ApiResponse<LoginResponse>>('/login', { email, password }),

  logout: () => api.post('/logout', {}, true),

  me: () => api.get<ApiResponse<User>>('/me', true),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.post(
      '/change-password',
      {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: newPassword,
      },
      true
    ),

  forgotPassword: (email: string) => api.post('/forgot-password', { email }),
  resetPassword: (email: string, token: string, password: string) =>
    api.post('/reset-password', {
      email,
      token,
      password,
      password_confirmation: password,
    }),
};

// ==========================================
// Profile Services
// ==========================================

export const profileService = {
  getPublicProfile: () => api.get<ApiResponse<Profile>>('/profile'),
  getSocialLinks: () => api.get<ApiResponse<SocialLink[]>>('/social-links'),
  getAdminProfile: () => api.get<ApiResponse<Profile>>('/klouviAdmin/profile', true),
  // `name` appartient à la table users : le backend le met à jour en même
  // temps que le profil.
  updateProfile: (data: Partial<Profile> & { name?: string }) =>
    api.put<ApiResponse<Profile>>('/klouviAdmin/profile', data, true),
  // Upload + sauvegarde atomiques de la photo (hero ou à propos).
  uploadPhoto: (formData: FormData) =>
    api.post<ApiResponse<Profile> & { url: string }>('/klouviAdmin/profile/photo', formData, true),
  // Rattache une image existante (médiathèque) au profil.
  updatePhotoUrl: (payload: { url: string; target: 'hero' | 'about' }) =>
    api.post<ApiResponse<Profile> & { url: string }>('/klouviAdmin/profile/photo-url', payload, true),
  updateSocialLinks: (links: Partial<SocialLink>[]) =>
    api.put<ApiResponse<Profile>>('/klouviAdmin/profile/social-links', { links }, true),
};

// ==========================================
// Project Services
// ==========================================

export const projectService = {
  getAdminProjectDetail: (id: string) => api.get<ApiResponse<Project>>(`/klouviAdmin/projects/${id}`, true),
  getProjects: (params?: Record<string, string>) => {
    const queryString = new URLSearchParams(params || {}).toString();
    return api.get<ApiResponse<PaginatedResponse<Project>>>(`/projects${queryString ? `?${queryString}` : ''}`);
  },
  getProject: (slug: string) => api.get<ApiResponse<Project>>(`/projects/${slug}`),
  getCategories: () => api.get<ApiResponse<Category[]>>('/categories'),
  getAdminProjects: () => api.get<ApiResponse<PaginatedResponse<Project>>>('/klouviAdmin/projects', true),
  getAdminProject: (id: string) => api.get<ApiResponse<Project>>(`/klouviAdmin/projects/${id}/edit`, true),
  createProject: (data: unknown) => api.post<ApiResponse<Project>>('/klouviAdmin/projects', data, true),
  updateProject: (id: string, data: unknown) => api.put<ApiResponse<Project>>(`/klouviAdmin/projects/${id}`, data, true),
  deleteProject: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/projects/${id}`, true),
};

// ==========================================
// Skills Services
// ==========================================

export const skillService = {
  getSkill: (id: string) => api.get<ApiResponse<Skill>>(`/klouviAdmin/skills/${id}`, true),
  getSkills: () => api.get<ApiResponse<Skill[]>>('/skills'),
  createSkill: (data: unknown) => api.post<ApiResponse<Skill>>('/klouviAdmin/skills', data, true),
  updateSkill: (id: string, data: unknown) => api.put<ApiResponse<Skill>>(`/klouviAdmin/skills/${id}`, data, true),
  deleteSkill: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/skills/${id}`, true),
};

// ==========================================
// Experience Services
// ==========================================

export const experienceService = {
  getExperience: (id: string) => api.get<ApiResponse<Experience>>(`/klouviAdmin/experiences/${id}`, true),
  getExperiences: () => api.get<ApiResponse<Experience[]>>('/experiences'),
  createExperience: (data: unknown) => api.post<ApiResponse<Experience>>('/klouviAdmin/experiences', data, true),
  updateExperience: (id: string, data: unknown) => api.put<ApiResponse<Experience>>(`/klouviAdmin/experiences/${id}`, data, true),
  deleteExperience: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/experiences/${id}`, true),
};

// ==========================================
// Education Services
// ==========================================

export const educationService = {
  getEducation: (id: string) => api.get<ApiResponse<Education>>(`/educations/${id}`),
  getEducations: () => api.get<ApiResponse<Education[]>>('/educations'),
  createEducation: (data: unknown) => api.post<ApiResponse<Education>>('/klouviAdmin/educations', data, true),
  updateEducation: (id: string, data: unknown) => api.put<ApiResponse<Education>>(`/klouviAdmin/educations/${id}`, data, true),
  deleteEducation: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/educations/${id}`, true),
};

// ==========================================
// Certification Services
// ==========================================

export const certificationService = {
  getCertification: (id: string) => api.get<ApiResponse<Certification>>(`/certifications/${id}`),
  getCertifications: () => api.get<ApiResponse<Certification[]>>('/certifications'),
  createCertification: (data: unknown) => api.post<ApiResponse<Certification>>('/klouviAdmin/certifications', data, true),
  updateCertification: (id: string, data: unknown) => api.put<ApiResponse<Certification>>(`/klouviAdmin/certifications/${id}`, data, true),
  deleteCertification: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/certifications/${id}`, true),
};

// ==========================================
// Timeline Services (combined experience, education, certification)
// ==========================================

export const timelineService = {
  getExperiences: () => api.get<ApiResponse<Experience[]>>('/experiences'),
  getExperience: (id: string) => api.get<ApiResponse<Experience>>(`/klouviAdmin/experiences/${id}`, true),
  getEducations: () => api.get<ApiResponse<Education[]>>('/educations'),
  getEducation: (id: string) => api.get<ApiResponse<Education>>(`/educations/${id}`),
  getCertifications: () => api.get<ApiResponse<Certification[]>>('/certifications'),
  getCertification: (id: string) => api.get<ApiResponse<Certification>>(`/certifications/${id}`),
  createSkill: (data: unknown) => api.post<ApiResponse<Skill>>('/klouviAdmin/skills', data, true),
  updateSkill: (id: string, data: unknown) => api.put<ApiResponse<Skill>>(`/klouviAdmin/skills/${id}`, data, true),
  deleteSkill: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/skills/${id}`, true),
  createExperience: (data: unknown) => api.post<ApiResponse<Experience>>('/klouviAdmin/experiences', data, true),
  updateExperience: (id: string, data: unknown) => api.put<ApiResponse<Experience>>(`/klouviAdmin/experiences/${id}`, data, true),
  deleteExperience: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/experiences/${id}`, true),
  createEducation: (data: unknown) => api.post<ApiResponse<Education>>('/klouviAdmin/educations', data, true),
  updateEducation: (id: string, data: unknown) => api.put<ApiResponse<Education>>(`/klouviAdmin/educations/${id}`, data, true),
  deleteEducation: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/educations/${id}`, true),
  createCertification: (data: unknown) => api.post<ApiResponse<Certification>>('/klouviAdmin/certifications', data, true),
  updateCertification: (id: string, data: unknown) => api.put<ApiResponse<Certification>>(`/klouviAdmin/certifications/${id}`, data, true),
  deleteCertification: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/certifications/${id}`, true),
};

// ==========================================
// Post Services
// ==========================================

export const postService = {
  getAdminPostDetail: (id: string) => api.get<ApiResponse<Post>>(`/klouviAdmin/posts/${id}`, true),
  getPosts: (params?: { category?: string; tag?: string; search?: string; page?: number }) => {
    // URLSearchParams transforme `undefined` en chaîne "undefined" : sans ce
    // filtre, le backend recevait category=undefined et ne renvoyait aucun article.
    const qs = new URLSearchParams(
      Object.entries(params || {})
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([key, value]) => [key, String(value)])
    ).toString();
    return api.get<ApiResponse<PaginatedResponse<Post>>>(`/posts${qs ? `?${qs}` : ''}`);
  },
  getPost: (slug: string) => api.get<ApiResponse<Post>>(`/posts/${slug}`),
  getCategories: () => api.get<ApiResponse<PostCategory[]>>('/post-categories'),
  getAdminPosts: () => api.get<ApiResponse<PaginatedResponse<Post>>>('/klouviAdmin/posts', true),
  getAdminPost: (id: string) => api.get<ApiResponse<Post>>(`/klouviAdmin/posts/${id}/edit`, true),
  createPost: (data: unknown) => api.post<ApiResponse<Post>>('/klouviAdmin/posts', data, true),
  updatePost: (id: string, data: unknown) => api.put<ApiResponse<Post>>(`/klouviAdmin/posts/${id}`, data, true),
  deletePost: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/posts/${id}`, true),
};

// ==========================================
// Contact Services
// ==========================================

export const contactService = {
  sendMessage: (data: { name: string; email: string; subject: string; message: string }) =>
    api.post<ApiResponse<Message>>('/contact', data),
  getMessages: (params?: { q?: string; status?: string; per_page?: number }) => {
    const qs = new URLSearchParams(
      Object.entries(params || {})
        .filter(([, value]) => value !== undefined && value !== '')
        .map(([key, value]) => [key, String(value)])
    ).toString();
    return api.get<ApiResponse<PaginatedResponse<Message>> & { unread_count: number }>(
      `/klouviAdmin/messages${qs ? `?${qs}` : ''}`,
      true
    );
  },
  getMessage: (id: string) => api.get<ApiResponse<Message>>(`/klouviAdmin/messages/${id}`, true),
  getUnreadCount: () =>
    api.get<ApiResponse<{ unread_count: number }>>('/klouviAdmin/messages/unread-count', true),
  toggleRead: (id: string) => api.put<ApiResponse<Message>>(`/klouviAdmin/messages/${id}/read`, {}, true),
  markUnread: (id: string) => api.put<ApiResponse<Message>>(`/klouviAdmin/messages/${id}/unread`, {}, true),
  reply: (id: string, body: string) =>
    api.post<ApiResponse<MessageReply>>(`/klouviAdmin/messages/${id}/reply`, { body }, true),
  deleteMessage: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/messages/${id}`, true),
};

// ==========================================
// Media Services
// ==========================================

export const mediaService = {
  getMedia: () => api.get<ApiResponse<PaginatedResponse<import('@/types').Media>>>('/klouviAdmin/media', true),
  getPublicMedia: () => api.get<ApiResponse<PaginatedResponse<import('@/types').Media>>>('/media'),
  getPublicMediaDetail: (id: string) => api.get<ApiResponse<import('@/types').Media>>(`/media/${id}`),
  upload: (formData: FormData) =>
    api.post<ApiResponse<import('@/types').Media>>('/klouviAdmin/media', formData, true),
  delete: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/media/${id}`, true),
};

// ==========================================
// CV Services
// ==========================================

export const cvService = {
  getActive: () => api.get<ApiResponse<CvFile>>('/cv'),
  download: () => api.get<ApiResponse<{ url: string; download_count: number }>>('/cv/download'),
  getAdminCVs: () => api.get<ApiResponse<CvFile[]>>('/klouviAdmin/cv', true),
  upload: (formData: FormData) =>
    api.post<ApiResponse<CvFile>>('/klouviAdmin/cv/upload', formData, true),
  update: (id: string, data: { version?: string; status?: 'draft' | 'published'; is_active?: boolean }) =>
    api.put<ApiResponse<CvFile>>(`/klouviAdmin/cv/${id}`, data, true),
  activate: (id: string) => api.post<ApiResponse<CvFile>>(`/klouviAdmin/cv/${id}/activate`, {}, true),
  delete: (id: string) => api.delete<ApiResponse<null>>(`/klouviAdmin/cv/${id}`, true),
};

// ==========================================
// Dashboard Services
// ==========================================

export const dashboardService = {
  getStats: () => api.get<ApiResponse<DashboardStats>>('/klouviAdmin/dashboard/stats', true),
  getVisits: (period = '30_days') =>
    api.get<ApiResponse<VisitData[]>>(`/klouviAdmin/dashboard/visits?period=${period}`, true),
  getPopularProjects: () =>
    api.get<ApiResponse<PopularItem[]>>('/klouviAdmin/dashboard/popular-projects', true),
  getPopularPosts: () =>
    api.get<ApiResponse<PopularItem[]>>('/klouviAdmin/dashboard/popular-posts', true),
};

// ==========================================
// Gmail / Notifications Services
// ==========================================

export const gmailService = {
  getStatus: () => api.get<ApiResponse<GmailStatus>>('/klouviAdmin/gmail/status', true),
  sendTest: (to?: string) =>
    api.post<ApiResponse<NotificationResult>>('/klouviAdmin/gmail/test', to ? { to } : {}, true),
};

export const notificationService = {
  list: (limit = 8) =>
    api.get<ApiResponse<NotificationData>>(`/klouviAdmin/notifications?limit=${limit}`, true),
};

export const searchService = {
  global: (query: string) =>
    api.get<ApiResponse<SearchResults>>(
      `/klouviAdmin/search?q=${encodeURIComponent(query)}`,
      true
    ),
};

// ==========================================
// Settings Services
// ==========================================

export const settingsService = {
  getSettings: () => api.get<ApiResponse<Record<string, string>>>('/klouviAdmin/settings', true),
  getPublicStats: () => api.get<ApiResponse<Record<string, string>>>('/settings/stats'),
  updateSettings: (settings: Record<string, string>) =>
    api.put<ApiResponse<Record<string, string>>>('/klouviAdmin/settings', { settings }, true),
};





