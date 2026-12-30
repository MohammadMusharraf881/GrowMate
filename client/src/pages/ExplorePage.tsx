import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { projectsApi, usersApi } from '../services/api';
import type {
  CollaborationType,
  PaginationMeta,
  PreferredExperienceLevel,
  Project,
  ProjectCategory,
  ProjectStatus,
} from '../types';
import { ProjectCard } from '../components/ProjectCard';
import { useAuth } from '../hooks/useAuth';

const CATEGORIES: Array<{ value: ProjectCategory | ''; label: string }> = [
  { value: '', label: 'All Categories' },
  { value: 'web_development', label: 'Web Development' },
  { value: 'mobile_applications', label: 'Mobile Applications' },
  { value: 'ai_ml', label: 'AI & Machine Learning' },
  { value: 'data_science', label: 'Data Science' },
  { value: 'open_source', label: 'Open Source' },
  { value: 'startup_ideas', label: 'Startup & Product Ideas' },
  { value: 'research', label: 'Research' },
  { value: 'creative_projects', label: 'Creative Projects' },
  { value: 'content_media', label: 'Content & Media' },
  { value: 'social_impact', label: 'Social Impact' },
  { value: 'other', label: 'Other' },
];

export function ExplorePage() {
  const { user, setUser } = useAuth();
  const [searchParams] = useSearchParams();

  const [projects, setProjects] = useState<Project[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState('');
  const [category, setCategory] = useState<ProjectCategory | ''>(
    (searchParams.get('category') as ProjectCategory) || ''
  );
  const [skill, setSkill] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<PreferredExperienceLevel | ''>('');
  const [collaborationType, setCollaborationType] = useState<CollaborationType | ''>('');
  const [status, setStatus] = useState<ProjectStatus | ''>('open');
  const [page, setPage] = useState(1);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectsApi.list({
        q,
        category,
        skill,
        experienceLevel,
        collaborationType,
        status,
        page,
        limit: 9,
      });
      setProjects(res.data);
      setMeta(res.meta);
    } catch {
      setError('Failed to load projects. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [q, category, skill, experienceLevel, collaborationType, status, page]);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const handleToggleSave = async (projectId: string) => {
    if (!user) return;
    const isSaved = user.savedProjectIds?.includes(projectId);
    const res = isSaved
      ? await usersApi.unsaveProject(projectId)
      : await usersApi.saveProject(projectId);
    setUser(res.data.user);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    void fetchProjects();
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>Explore Projects</h1>
          <p style={{ marginBottom: 0 }}>
            Discover real projects looking for collaborators across engineering, design, research,
            and media.
          </p>
        </div>
        <Link to="/projects/new" className="btn btn-primary">
          Start a Project
        </Link>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '12px',
          marginBottom: '28px',
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted-ui)',
            }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: '36px' }}
            placeholder="Search title, tech, or skills..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="select"
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as ProjectCategory | '');
            setPage(1);
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c.label} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          className="input"
          placeholder="Skill (e.g. React, Figma)"
          value={skill}
          onChange={(e) => {
            setSkill(e.target.value);
            setPage(1);
          }}
        />

        <select
          className="select"
          aria-label="Filter by collaboration type"
          value={collaborationType}
          onChange={(e) => {
            setCollaborationType(e.target.value as CollaborationType | '');
            setPage(1);
          }}
        >
          <option value="">All Arrangements</option>
          <option value="voluntary">Voluntary / Unpaid</option>
          <option value="open_source">Open Source</option>
          <option value="startup_exploration">Startup Exploration</option>
          <option value="paid">Paid Collaboration</option>
          <option value="other">Other</option>
        </select>

        <select
          className="select"
          aria-label="Filter by experience level"
          value={experienceLevel}
          onChange={(e) => {
            setExperienceLevel(e.target.value as PreferredExperienceLevel | '');
            setPage(1);
          }}
        >
          <option value="">All Difficulty Levels</option>
          <option value="beginner">Beginner Friendly</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        <select
          className="select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ProjectStatus | '');
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </form>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchProjects}>
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid-projects">
          <div className="skeleton" style={{ height: '240px' }} />
          <div className="skeleton" style={{ height: '240px' }} />
          <div className="skeleton" style={{ height: '240px' }} />
        </div>
      ) : projects.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h3>No matching projects found</h3>
          <p>Try clearing a filter or start a new project of your own.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQ('');
              setCategory('');
              setSkill('');
              setExperienceLevel('');
              setCollaborationType('');
              setStatus('open');
              setPage(1);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid-projects">
            {projects.map((project) => (
              <ProjectCard
                key={project._id}
                project={project}
                isSaved={Boolean(user?.savedProjectIds?.includes(project._id))}
                onToggleSave={user ? handleToggleSave : undefined}
              />
            ))}
          </div>

          {meta.totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '12px',
                marginTop: '32px',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
