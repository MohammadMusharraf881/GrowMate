import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsApi, usersApi } from '../services/api';
import type { Application, Project } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export function MyProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'projects' | 'applications'>('projects');

  useEffect(() => {
    Promise.all([usersApi.getMyProjects(), applicationsApi.listMine()])
      .then(([projRes, appRes]) => {
        setProjects(projRes.data.projects);
        setApplications(appRes.data.applications);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>My Projects</h1>
          <p style={{ marginBottom: 0 }}>
            Track projects you organize or joined, and follow your submitted applications.
          </p>
        </div>
        <Link to="/projects/new" className="btn btn-primary">
          Start Project
        </Link>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '24px',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '24px',
        }}
      >
        <button
          type="button"
          onClick={() => setTab('projects')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: tab === 'projects' ? '2px solid var(--text-primary)' : '2px solid transparent',
            padding: '10px 0',
            fontWeight: 600,
            cursor: 'pointer',
            color: tab === 'projects' ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          Active & Completed Projects ({projects.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('applications')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: tab === 'applications' ? '2px solid var(--text-primary)' : '2px solid transparent',
            padding: '10px 0',
            fontWeight: 600,
            cursor: 'pointer',
            color: tab === 'applications' ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          My Applications ({applications.length})
        </button>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '200px' }} />
      ) : tab === 'projects' ? (
        projects.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <h3>No projects yet</h3>
            <p>Explore open projects to join or start your own.</p>
            <Link to="/explore" className="btn btn-primary btn-sm">
              Explore Projects
            </Link>
          </div>
        ) : (
          <div className="grid-projects">
            {projects.map((p) => (
              <div key={p._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-warm">{p.myRole ?? 'member'}</span>
                  <StatusBadge status={p.status} />
                </div>
                <h3 style={{ margin: 0 }}>{p.title}</h3>
                <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>
                  {p.activeMemberCount}/{p.teamSize} members · {p.expectedDuration}
                </p>
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '8px' }}>
                  <Link to={`/projects/${p._id}/workspace`} className="btn btn-primary btn-sm">
                    Open Workspace
                  </Link>
                  <Link to={`/projects/${p._id}`} className="btn btn-secondary btn-sm">
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : applications.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <h3>You haven&apos;t applied to any projects yet.</h3>
          <p>Browse open projects and explain how you can contribute.</p>
          <Link to="/explore" className="btn btn-primary btn-sm">
            Explore Projects
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {applications.map((app) => {
            const proj = typeof app.projectId === 'object' ? (app.projectId as Project) : null;
            return (
              <div
                key={app._id}
                className="card-elevated"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ maxWidth: '680px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.0625rem' }}>
                      {proj ? (
                        <Link to={`/projects/${proj._id}`}>{proj.title}</Link>
                      ) : (
                        'Project'
                      )}
                    </h3>
                    <StatusBadge status={app.status} />
                  </div>
                  <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>{app.contributionNote}</p>
                </div>
                {proj && app.status === 'accepted' && (
                  <Link to={`/projects/${proj._id}/workspace`} className="btn btn-primary btn-sm">
                    Open Workspace
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
