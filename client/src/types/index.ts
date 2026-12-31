export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deleted';
export type PreferredExperienceLevel = 'any' | 'beginner' | 'intermediate' | 'advanced';

export type ProjectCategory =
  | 'web_development'
  | 'mobile_applications'
  | 'ai_ml'
  | 'data_science'
  | 'open_source'
  | 'startup_ideas'
  | 'research'
  | 'creative_projects'
  | 'content_media'
  | 'social_impact'
  | 'other'
  | 'technology'
  | 'creative'
  | 'business'
  | 'community'
  | 'hobby';

export type ProjectStatus = 'open' | 'in_progress' | 'completed';
export type RecruitmentStatus = 'open' | 'paused' | 'closed';
export type CollaborationType =
  | 'voluntary'
  | 'paid'
  | 'open_source'
  | 'startup_exploration'
  | 'other';
export type ProjectStage = 'idea' | 'planning' | 'building' | 'testing' | 'launched';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected';
export type MilestoneStatus = 'todo' | 'in_progress' | 'done';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ResourceType = 'github' | 'figma' | 'docs' | 'demo' | 'other';

export interface RequiredRole {
  title: string;
  count: number;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  avatarUrl?: string;
  bio?: string;
  experienceLevel: ExperienceLevel;
  skills: string[];
  interests: string[];
  preferredRoles?: string[];
  availability?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  savedProjectIds?: string[];
  role?: UserRole;
  accountStatus?: AccountStatus;
  createdAt?: string;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  experienceLevel: ExperienceLevel;
  skillsCount: number;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  adminCount: number;
  recentUsers: number;
}

export interface UserSummary {
  _id: string;
  name: string;
  avatarUrl?: string;
  bio?: string;
  experienceLevel?: ExperienceLevel;
  skills?: string[];
  interests?: string[];
  preferredRoles?: string[];
  availability?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  completedCollaborations?: number;
  averageRating?: number | null;
  reviewCount?: number;
}

export interface UserContribution {
  project: Project;
  role: 'organizer' | 'member';
  projectRole: string;
  contributionSummary: string;
}

export interface Project {
  _id: string;
  organizerId: string | UserSummary;
  title: string;
  description: string;
  problemStatement?: string;
  proposedSolution?: string;
  category: ProjectCategory;
  requiredSkills: string[];
  requiredRoles?: RequiredRole[];
  preferredExperienceLevel?: PreferredExperienceLevel;
  preferredAvailability?: string;
  weeklyCommitment?: string;
  collaborationType?: CollaborationType;
  termsDetails?: string;
  whatYouGain?: string;
  goals?: string[];
  expectedDuration: string;
  teamSize: number;
  activeMemberCount: number;
  applicationDeadline?: string | null;
  stage?: ProjectStage;
  recruitmentStatus?: RecruitmentStatus;
  visibility?: 'public' | 'private';
  coverImageUrl?: string;
  githubUrl?: string;
  demoUrl?: string;
  referenceUrl?: string;
  status: ProjectStatus;
  outcomeSummary?: string;
  outcomeUrl?: string;
  showcaseScreenshots?: string[];
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  myRole?: 'organizer' | 'member';
}

export interface ProjectUpdateItem {
  _id: string;
  projectId: string;
  authorId: UserSummary;
  content: string;
  createdAt: string;
}

export interface TeamMember {
  _id: string;
  projectId: string;
  userId: UserSummary;
  role: 'organizer' | 'member';
  projectRole?: string;
  contributionSummary?: string;
  status: 'active' | 'removed' | 'left';
  joinedAt: string;
}

export interface Application {
  _id: string;
  projectId: string | Project;
  applicantId: string | UserSummary;
  roleApplied?: string;
  relevantSkills?: string[];
  introduction?: string;
  whyJoin?: string;
  experience?: string;
  portfolioUrl?: string;
  availability?: string;
  contributionNote: string;
  decisionNote?: string;
  status: ApplicationStatus;
  reviewedAt?: string;
  createdAt: string;
}

export interface Milestone {
  _id: string;
  projectId: string;
  title: string;
  description?: string;
  status: MilestoneStatus;
  assigneeId?: UserSummary | null;
  dueDate?: string | null;
  completedAt?: string | null;
  createdBy: string;
  createdAt: string;
}

export interface TaskItem {
  _id: string;
  projectId: string | { _id: string; title: string };
  title: string;
  description?: string;
  assigneeId?: UserSummary | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string | null;
  createdAt: string;
}

export interface ProjectResourceItem {
  _id: string;
  projectId: string;
  title: string;
  type: ResourceType;
  url: string;
  addedBy?: UserSummary;
  createdAt: string;
}

export interface WorkspaceData {
  project: Project;
  teamMembers: TeamMember[];
  milestones: Milestone[];
  tasks: TaskItem[];
  resources: ProjectResourceItem[];
  updates: ProjectUpdateItem[];
  progress: {
    total: number;
    completed: number;
    percent: number;
  };
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type CollaboratorSort = 'relevance' | 'rating' | 'collaborations' | 'recent';

export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'expired';

export interface ProjectInvitation {
  _id: string;
  projectId: Project;
  inviterId: UserSummary;
  inviteeId: UserSummary;
  roleTitle: string;
  message: string;
  status: InvitationStatus;
  respondedAt?: string;
  expiresAt: string;
  createdAt: string;
}

export interface ReviewItem {
  _id: string;
  projectId: { _id: string; title: string; category?: string } | string;
  reviewerId: UserSummary;
  revieweeId: UserSummary;
  overallRating: number;
  communicationRating: number;
  reliabilityRating: number;
  contributionRating: number;
  collaborationRating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewStats {
  averageRating: number | null;
  reviewCount: number;
  breakdown: {
    communication: number | null;
    reliability: number | null;
    contribution: number | null;
    collaboration: number | null;
  };
}
