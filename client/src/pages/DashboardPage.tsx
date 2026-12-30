import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  applicationsApi,
  notificationsApi,
  usersApi,
  workspaceApi,
} from '../services/api';
import type {
  Application,
  NotificationItem,
  Project,
  TaskItem,
} from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [savedProjects, setSavedProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, sRes, tRes, appRes, nRes] = await Promise.all([
        usersApi.getMyProjects(),
        usersApi.getSavedProjects(),
        workspaceApi.getMyTasks(),
        applicationsApi.listMine(),
        notificationsApi.list(1, 5),
      ]);
      setProjects(pRes.data.projects);
      setSavedProjects(sRes.data.projects);
      setTasks(tRes.data.tasks);
      setApplications(appRes.data.applications);
      setNotifications(nRes.data.items);
    } catch {
      setError('Unable to load your dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <div className="skeleton" style={{ height: '380px' }} />;

  if (error) {
    return (
      <div className="alert alert-error" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <span>{error}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard}>
          Try Again
        </button>
      </div>
    );
  }

  const pendingApps = applications.filter((a) => a.status === 'pending');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>Welcome, {user?.name}</h1>
          <p style={{ marginBottom: 0 }}>Your projects, assigned tasks, applications, and saved bookmarks.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/explore" className="btn btn-secondary btn-sm">Explore Projects</Link>
          <Link to="/projects/new" className="btn btn-primary btn-sm">Start Project</Link>
        </div>
      </div>

      {/* My Projects */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>My Projects ({projects.length})</h2>
          <Link to="/my-projects" style={{ fontSize: '0.875rem', fontWeight: 600 }}>View all →</Link>
        </div>
        {projects.length === 0 ? (
          <div className="card">
            <h3 style={{ fontSize: '1rem', marginBottom: '6px' }}>Your collaboration journey starts here.</h3>
            <p style={{ marginBottom: '12px' }}>You haven&apos;t joined or created any projects yet.</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link to="/explore" className="btn btn-primary btn-sm">Explore Projects</Link>
              <Link to="/projects/new" className="btn btn-outline btn-sm">Create Your First Project</Link>
            </div>
          </div>
        ) : (
          <div className="grid-projects">
            {projects.map((p) => (
              <div key={p._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="badge badge-sage">{p.myRole ?? 'member'}</span>
                  <StatusBadge status={p.status} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.0625rem' }}>{p.title}</h3>
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  <Link to={`/projects/${p._id}/workspace`} className="btn btn-primary btn-sm">Team Workspace</Link>
                  <Link to={`/projects/${p._id}`} className="btn btn-secondary btn-sm">Details</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tasks Assigned to Me & Saved Projects */}
      <div className="grid-2">
        <section className="card-elevated">
          <h2 style={{ fontSize: '1.125rem', marginBottom: '12px' }}>Tasks Assigned to Me ({tasks.length})</h2>
          {tasks.length === 0 ? (
            <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>No open tasks assigned to you right now.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {tasks.slice(0, 5).map((t) => {
                const proj = typeof t.projectId === 'object' ? t.projectId : null;
                return (
                  <Link
                    key={t._id}
                    to={proj ? `/projects/${proj._id}/workspace` : '/my-projects'}
                    className="card"
                    style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.title}</div>
                      {proj && <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{proj.title}</div>}
                    </div>
                    <StatusBadge status={t.priority} />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="card-elevated">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <h2 style={{ fontSize: '1.125rem', margin: 0 }}>Saved Projects ({savedProjects.length})</h2>
            <Link to="/notifications" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Notifications</Link>
          </div>
          {savedProjects.length === 0 ? (
            <p style={{ fontSize: '0.875rem', marginBottom: '12px' }}>No saved projects yet. Bookmark interesting projects while exploring.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
              {savedProjects.slice(0, 4).map((p) => (
                <Link key={p._id} to={`/projects/${p._id}`} className="card" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.title}</span>
                  <StatusBadge status={p.status} />
                </Link>
              ))}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', fontSize: '0.875rem' }}>
            <div style={{ marginBottom: '6px' }}>Pending applications: <strong>{pendingApps.length}</strong></div>
            <strong>Recent Notifications:</strong>{' '}
            {notifications.length === 0 ? (
              <span style={{ color: 'var(--text-secondary)' }}>You&apos;re all caught up.</span>
            ) : (
              notifications.slice(0, 2).map((n) => (
                <Link key={n._id} to={n.link} style={{ display: 'block', padding: '2px 0' }}>
                  • {n.title}
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
