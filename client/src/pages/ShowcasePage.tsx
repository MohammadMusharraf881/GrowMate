import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ExternalLink, FolderGit2 } from 'lucide-react';
import { projectsApi } from '../services/api';
import type { Project, UserSummary } from '../types';

export function ShowcasePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    projectsApi
      .list({ status: 'completed', limit: 24 })
      .then((res) => setProjects(res.data))
      .catch(() => setError('Failed to load completed projects.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div style={{ marginBottom: '28px' }}>
        <span className="badge badge-warm" style={{ marginBottom: '10px' }}>
          <Award size={12} style={{ marginRight: '4px' }} />
          Project Showcase
        </span>
        <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>Completed Projects</h1>
        <p style={{ marginBottom: 0 }}>
          Real projects built and shipped by teams on GrowMate.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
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
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <h3>No completed projects showcased yet</h3>
          <p>When teams finish their milestones and mark a project complete, it appears here.</p>
          <Link to="/explore" className="btn btn-primary btn-sm">
            Browse Open Projects
          </Link>
        </div>
      ) : (
        <div className="grid-projects">
          {projects.map((p) => {
            const organizer =
              typeof p.organizerId === 'object' && p.organizerId !== null
                ? (p.organizerId as UserSummary)
                : null;
            return (
              <div key={p._id} className="card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-sage">{p.category.replace(/_/g, ' ')}</span>
                  <span className="badge badge-success">Completed</span>
                </div>
                <h2 style={{ fontSize: '1.125rem', margin: 0 }}>
                  <Link to={`/projects/${p._id}`}>{p.title}</Link>
                </h2>
                {p.problemStatement && (
                  <p style={{ fontSize: '0.84rem', marginBottom: 0 }}>
                    <strong>Problem:</strong> {p.problemStatement}
                  </p>
                )}
                <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>
                  {p.outcomeSummary || p.description}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {p.requiredSkills.slice(0, 4).map((s) => (
                    <span key={s} className="skill-chip">
                      {s}
                    </span>
                  ))}
                </div>
                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.8125rem',
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {organizer ? `Led by ${organizer.name}` : `${p.activeMemberCount} builders`}
                  </span>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {p.githubUrl && (
                      <a href={p.githubUrl} target="_blank" rel="noreferrer" aria-label="GitHub">
                        <FolderGit2 size={15} />
                      </a>
                    )}
                    {p.outcomeUrl ? (
                      <a
                        href={p.outcomeUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
                      >
                        Demo <ExternalLink size={13} />
                      </a>
                    ) : (
                      <Link to={`/projects/${p._id}`} style={{ fontWeight: 600 }}>
                        Details →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
