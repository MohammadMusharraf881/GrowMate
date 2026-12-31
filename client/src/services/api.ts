import type {
  AdminStats,
  AdminUserItem,
  Application,
  CollaborationType,
  CollaboratorSort,
  ExperienceLevel,
  InvitationStatus,
  Milestone,
  MilestoneStatus,
  NotificationItem,
  PaginationMeta,
  PreferredExperienceLevel,
  Project,
  ProjectCategory,
  ProjectInvitation,
  ProjectResourceItem,
  ProjectStatus,
  ProjectUpdateItem,
  RecruitmentStatus,
  ResourceType,
  ReviewItem,
  ReviewStats,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamMember,
  User,
  UserContribution,
  UserRole,
  UserSummary,
  WorkspaceData,
} from '../types';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    details?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function attemptRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');

  const res = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (
    res.status === 401 &&
    retry &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshed = await attemptRefresh();
    if (refreshed) {
      return request<T>(path, options, false);
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new ApiError(
      json?.error?.message || 'Request failed',
      res.status,
      json?.error?.code || 'API_ERROR',
      json?.error?.details
    );
  }

  return json as T;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ success: true; data: { user: User } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ success: true; data: { user: User } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  logout: () => request<{ success: true }>('/auth/logout', { method: 'POST' }),
  me: () => request<{ success: true; data: { user: User } }>('/auth/me'),
};

export const usersApi = {
  getProfile: (id: string) =>
    request<{
      success: true;
      data: {
        user: User;
        createdProjects: Project[];
        joinedProjects: Project[];
        contributions: UserContribution[];
        completedCollaborations?: number;
        averageRating?: number | null;
        reviewCount?: number;
      };
    }>(`/users/${id}`),
  updateMe: (body: Record<string, unknown>) =>
    request<{ success: true; data: { user: User } }>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteMe: (password: string) =>
    request<{ success: true; data: { deletedUserId: string; transferredProjects: number } }>(
      '/users/me',
      {
        method: 'DELETE',
        body: JSON.stringify({ password }),
      }
    ),
  getMyProjects: () =>
    request<{ success: true; data: { projects: Project[] } }>('/users/me/projects'),
  getSavedProjects: () =>
    request<{ success: true; data: { projects: Project[] } }>('/users/me/saved-projects'),
  saveProject: (projectId: string) =>
    request<{ success: true; data: { user: User } }>(`/users/me/saved-projects/${projectId}`, {
      method: 'POST',
    }),
  unsaveProject: (projectId: string) =>
    request<{ success: true; data: { user: User } }>(`/users/me/saved-projects/${projectId}`, {
      method: 'DELETE',
    }),
  listCollaborators: (params: {
    q?: string;
    skill?: string;
    role?: string;
    experienceLevel?: ExperienceLevel | '';
  }) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.skill) search.set('skill', params.skill);
    if (params.role) search.set('role', params.role);
    if (params.experienceLevel) search.set('experienceLevel', params.experienceLevel);
    const qs = search.toString();
    return request<{ success: true; data: { users: UserSummary[] } }>(
      `/users/collaborators${qs ? `?${qs}` : ''}`
    );
  },
};

export const projectsApi = {
  list: (params: {
    q?: string;
    category?: ProjectCategory | '';
    skill?: string;
    status?: ProjectStatus | '';
    experienceLevel?: PreferredExperienceLevel | '';
    collaborationType?: CollaborationType | '';
    recruitmentStatus?: RecruitmentStatus | '';
    page?: number;
    limit?: number;
  }) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.category) search.set('category', params.category);
    if (params.skill) search.set('skill', params.skill);
    if (params.status) search.set('status', params.status);
    if (params.experienceLevel) search.set('experienceLevel', params.experienceLevel);
    if (params.collaborationType) search.set('collaborationType', params.collaborationType);
    if (params.recruitmentStatus) search.set('recruitmentStatus', params.recruitmentStatus);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request<{ success: true; data: Project[]; meta: PaginationMeta }>(
      `/projects${qs ? `?${qs}` : ''}`
    );
  },
  getById: (id: string) =>
    request<{
      success: true;
      data: {
        project: Project;
        teamMembers: TeamMember[];
        skillCoverage: {
          coveredSkills: string[];
          neededSkills: string[];
          openSpots: number;
        };
        myApplicationStatus: string | null;
        myMembershipRole: string | null;
      };
    }>(`/projects/${id}`),
  create: (body: Record<string, unknown>) =>
    request<{ success: true; data: { project: Project } }>('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: Record<string, unknown>) =>
    request<{ success: true; data: { project: Project } }>(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  remove: (id: string) => request<{ success: true }>(`/projects/${id}`, { method: 'DELETE' }),
};

export const applicationsApi = {
  apply: (
    projectId: string,
    body: {
      roleApplied?: string;
      relevantSkills?: string[];
      introduction?: string;
      whyJoin?: string;
      experience?: string;
      portfolioUrl?: string;
      availability?: string;
      contributionNote: string;
    }
  ) =>
    request<{ success: true; data: { application: Application } }>(
      `/projects/${projectId}/applications`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  listForProject: (projectId: string) =>
    request<{ success: true; data: { applications: Application[] } }>(
      `/projects/${projectId}/applications`
    ),
  listMine: () =>
    request<{ success: true; data: { applications: Application[] } }>('/applications/me'),
  review: (appId: string, decision: 'accepted' | 'rejected', decisionNote = '') =>
    request<{ success: true; data: { application: Application } }>(
      `/applications/${appId}/review`,
      { method: 'PATCH', body: JSON.stringify({ decision, decisionNote }) }
    ),
};

export const workspaceApi = {
  get: (projectId: string) =>
    request<{ success: true; data: WorkspaceData }>(`/projects/${projectId}/workspace`),
  createUpdate: (projectId: string, content: string) =>
    request<{ success: true; data: { update: ProjectUpdateItem } }>(
      `/projects/${projectId}/updates`,
      { method: 'POST', body: JSON.stringify({ content }) }
    ),
  removeMember: (projectId: string, userId: string) =>
    request<{ success: true }>(`/projects/${projectId}/team/${userId}`, { method: 'DELETE' }),
  updateMemberContribution: (
    projectId: string,
    userId: string,
    body: { projectRole?: string; contributionSummary?: string }
  ) =>
    request<{ success: true }>(`/projects/${projectId}/team/${userId}/contribution`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  createMilestone: (
    projectId: string,
    body: { title: string; description?: string; assigneeId?: string | null; dueDate?: string | null }
  ) =>
    request<{ success: true; data: { milestone: Milestone } }>(
      `/projects/${projectId}/milestones`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  updateMilestoneStatus: (projectId: string, milestoneId: string, status: MilestoneStatus) =>
    request<{ success: true; data: { milestone: Milestone } }>(
      `/projects/${projectId}/milestones/${milestoneId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    ),
  deleteMilestone: (projectId: string, milestoneId: string) =>
    request<{ success: true }>(`/projects/${projectId}/milestones/${milestoneId}`, {
      method: 'DELETE',
    }),
  createTask: (
    projectId: string,
    body: {
      title: string;
      description?: string;
      assigneeId?: string | null;
      priority?: TaskPriority;
      dueDate?: string | null;
    }
  ) =>
    request<{ success: true; data: { task: TaskItem } }>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateTaskStatus: (projectId: string, taskId: string, status: TaskStatus) =>
    request<{ success: true; data: { task: TaskItem } }>(
      `/projects/${projectId}/tasks/${taskId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    ),
  deleteTask: (projectId: string, taskId: string) =>
    request<{ success: true }>(`/projects/${projectId}/tasks/${taskId}`, { method: 'DELETE' }),
  getMyTasks: () => request<{ success: true; data: { tasks: TaskItem[] } }>('/tasks/me'),
  createResource: (
    projectId: string,
    body: { title: string; type: ResourceType; url: string }
  ) =>
    request<{ success: true; data: { resource: ProjectResourceItem } }>(
      `/projects/${projectId}/resources`,
      { method: 'POST', body: JSON.stringify(body) }
    ),
  deleteResource: (projectId: string, resourceId: string) =>
    request<{ success: true }>(`/projects/${projectId}/resources/${resourceId}`, {
      method: 'DELETE',
    }),
};

export const reportsApi = {
  create: (body: {
    targetType: 'project' | 'user';
    targetId: string;
    reason: 'spam' | 'harassment' | 'misleading' | 'inappropriate' | 'other';
    details?: string;
  }) => request<{ success: true }>('/reports', { method: 'POST', body: JSON.stringify(body) }),
};

export const notificationsApi = {
  list: (page = 1, limit = 20) =>
    request<{
      success: true;
      data: { items: NotificationItem[]; unreadCount: number; meta: PaginationMeta };
    }>(`/notifications?page=${page}&limit=${limit}`),
  markRead: (id: string) =>
    request<{ success: true }>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () =>
    request<{ success: true }>('/notifications/read-all', { method: 'PATCH' }),
};

export const collaboratorsApi = {
  search: (params: {
    q?: string;
    skill?: string;
    role?: string;
    availability?: string;
    category?: string;
    interest?: string;
    experienceLevel?: ExperienceLevel | '';
    sort?: CollaboratorSort;
    page?: number;
    limit?: number;
  }) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.skill) search.set('skill', params.skill);
    if (params.role) search.set('role', params.role);
    if (params.availability) search.set('availability', params.availability);
    if (params.category) search.set('category', params.category);
    if (params.interest) search.set('interest', params.interest);
    if (params.experienceLevel) search.set('experienceLevel', params.experienceLevel);
    if (params.sort) search.set('sort', params.sort);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request<{ success: true; data: UserSummary[]; meta: PaginationMeta }>(
      `/collaborators${qs ? `?${qs}` : ''}`
    );
  },
};

export const invitationsApi = {
  send: (body: { projectId: string; inviteeId: string; roleTitle: string; message: string }) =>
    request<{ success: true; data: { invitation: ProjectInvitation } }>('/invitations', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listReceived: (status?: InvitationStatus | '') =>
    request<{ success: true; data: { invitations: ProjectInvitation[] } }>(
      `/invitations/received${status ? `?status=${status}` : ''}`
    ),
  listSent: (status?: InvitationStatus | '', projectId?: string) => {
    const search = new URLSearchParams();
    if (status) search.set('status', status);
    if (projectId) search.set('projectId', projectId);
    const qs = search.toString();
    return request<{ success: true; data: { invitations: ProjectInvitation[] } }>(
      `/invitations/sent${qs ? `?${qs}` : ''}`
    );
  },
  accept: (id: string) =>
    request<{ success: true; data: { invitation: ProjectInvitation } }>(
      `/invitations/${id}/accept`,
      { method: 'PATCH' }
    ),
  decline: (id: string) =>
    request<{ success: true; data: { invitation: ProjectInvitation } }>(
      `/invitations/${id}/decline`,
      { method: 'PATCH' }
    ),
  withdraw: (id: string) =>
    request<{ success: true; data: { invitation: ProjectInvitation } }>(
      `/invitations/${id}/withdraw`,
      { method: 'PATCH' }
    ),
};

export const reviewsApi = {
  create: (body: {
    projectId: string;
    revieweeId: string;
    overallRating: number;
    communicationRating: number;
    reliabilityRating: number;
    contributionRating: number;
    collaborationRating: number;
    comment: string;
  }) =>
    request<{ success: true; data: { review: ReviewItem } }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getForUser: (userId: string) =>
    request<{ success: true; data: { reviews: ReviewItem[]; stats: ReviewStats } }>(
      `/users/${userId}/reviews`
    ),
  getForProject: (projectId: string) =>
    request<{ success: true; data: { reviews: ReviewItem[]; stats: ReviewStats } }>(
      `/projects/${projectId}/reviews`
    ),
  report: (reviewId: string) =>
    request<{ success: true; data: { reportCount: number; status: string } }>(
      `/reviews/${reviewId}/report`,
      { method: 'PATCH' }
    ),
};

export const adminApi = {
  listUsers: (params: {
    q?: string;
    role?: UserRole | '';
    sort?: 'newest' | 'oldest';
    page?: number;
    limit?: number;
  }) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.role) search.set('role', params.role);
    if (params.sort) search.set('sort', params.sort);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request<{
      success: true;
      data: {
        stats: AdminStats;
        users: AdminUserItem[];
        meta: PaginationMeta;
      };
    }>(`/admin/users${qs ? `?${qs}` : ''}`);
  },
  getUser: (userId: string) =>
    request<{
      success: true;
      data: {
        user: User;
        activity: {
          ownedProjectsCount: number;
          activeMembershipsCount: number;
          reviewsCount: number;
        };
      };
    }>(`/admin/users/${userId}`),
  deleteUser: (userId: string) =>
    request<{ success: true; data: { deletedUserId: string; transferredProjects: number } }>(
      `/admin/users/${userId}`,
      { method: 'DELETE' }
    ),
};
