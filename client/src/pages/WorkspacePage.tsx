import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Plus, Trash2, UserMinus } from 'lucide-react';
import { ApiError, projectsApi, workspaceApi } from '../services/api';
import type {
  MilestoneStatus,
  ResourceType,
  TaskPriority,
  TaskStatus,
  UserSummary,
  WorkspaceData,
} from '../types';
import { useAuth } from '../hooks/useAuth';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';

type WorkspaceTab = 'overview' | 'team' | 'tasks' | 'milestones' | 'discussions' | 'resources';

export function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Task filters & modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tPriority, setTPriority] = useState<TaskPriority>('medium');
  const [tAssignee, setTAssignee] = useState('');
  const [tFilterStatus, setTFilterStatus] = useState<TaskStatus | ''>('');
  const [tFilterMember, setTFilterMember] = useState('');
  const [tOnlyMine, setTOnlyMine] = useState(false);

  // Milestone modal
  const [createOpen, setCreateOpen] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mAssignee, setMAssignee] = useState('');

  // Resource modal
  const [resModalOpen, setResModalOpen] = useState(false);
  const [rTitle, setRTitle] = useState('');
  const [rType, setRType] = useState<ResourceType>('github');
  const [rUrl, setRUrl] = useState('');

  // Complete project modal
  const [completeOpen, setCompleteOpen] = useState(false);
  const [outcomeSummary, setOutcomeSummary] = useState('');
  const [outcomeUrl, setOutcomeUrl] = useState('');

  // Discussions
  const [updateText, setUpdateText] = useState('');

  const loadWorkspace = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await workspaceApi.get(id);
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load workspace');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setError('');
    try {
      await workspaceApi.createTask(id, {
        title: tTitle,
        description: tDesc,
        priority: tPriority,
        assigneeId: tAssignee || null,
      });
      setTTitle('');
      setTDesc('');
      setTAssignee('');
      setTaskModalOpen(false);
      setSuccess('Task created.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create task');
    }
  };

  const handleTaskStatus = async (taskId: string, status: TaskStatus) => {
    if (!id) return;
    try {
      await workspaceApi.updateTaskStatus(id, taskId, status);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!id || !window.confirm('Delete this task?')) return;
    try {
      await workspaceApi.deleteTask(id, taskId);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete task');
    }
  };

  const handleCreateMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await workspaceApi.createMilestone(id, {
        title: mTitle,
        description: mDesc,
        assigneeId: mAssignee || null,
      });
      setMTitle('');
      setMDesc('');
      setMAssignee('');
      setCreateOpen(false);
      setSuccess('Milestone created.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create milestone');
    }
  };

  const handleMilestoneStatus = async (milestoneId: string, status: MilestoneStatus) => {
    if (!id) return;
    try {
      await workspaceApi.updateMilestoneStatus(id, milestoneId, status);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update milestone');
    }
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    if (!id || !window.confirm('Delete this milestone?')) return;
    try {
      await workspaceApi.deleteMilestone(id, milestoneId);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete milestone');
    }
  };

  const handleAddResource = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await workspaceApi.createResource(id, { title: rTitle, type: rType, url: rUrl });
      setRTitle('');
      setRUrl('');
      setResModalOpen(false);
      setSuccess('Resource link added.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add resource');
    }
  };

  const handleDeleteResource = async (resourceId: string) => {
    if (!id) return;
    try {
      await workspaceApi.deleteResource(id, resourceId);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove resource');
    }
  };

  const handleRemoveMember = async (userId: string, name: string) => {
    if (!id || !window.confirm(`Remove ${name} from the team?`)) return;
    try {
      await workspaceApi.removeMember(id, userId);
      setSuccess(`${name} was removed from the team.`);
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove member');
    }
  };

  const handlePostUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !updateText.trim()) return;
    try {
      await workspaceApi.createUpdate(id, updateText.trim());
      setUpdateText('');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to post update');
    }
  };

  const handleCompleteProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await projectsApi.update(id, {
        status: 'completed',
        outcomeSummary: outcomeSummary || undefined,
        outcomeUrl: outcomeUrl || undefined,
      });
      setCompleteOpen(false);
      setSuccess('Project marked as completed and added to Showcase!');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to complete project');
    }
  };

  if (loading) return <div className="skeleton" style={{ height: '380px' }} />;
  if (!data) {
    return (
      <div className="alert alert-error">
        {error || 'Workspace unavailable'}{' '}
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadWorkspace}>
          Try Again
        </button>
      </div>
    );
  }

  const { project, teamMembers, milestones, tasks = [], resources = [], updates = [], progress } = data;
  const organizerId =
    typeof project.organizerId === 'object'
      ? (project.organizerId as UserSummary)._id
      : project.organizerId;
  const isOrganizer = Boolean(user && user.id === organizerId);

  const filteredTasks = tasks.filter((t) => {
    if (tFilterStatus && t.status !== tFilterStatus) return false;
    if (tOnlyMine && (!user || t.assigneeId?._id !== user.id)) return false;
    if (tFilterMember && t.assigneeId?._id !== tFilterMember) return false;
    return true;
  });

  const tabs: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'team', label: `Team (${teamMembers.length})` },
    { id: 'tasks', label: `Tasks (${tasks.length})` },
    { id: 'milestones', label: `Milestones (${milestones.length})` },
    { id: 'discussions', label: `Discussions (${updates.length})` },
    { id: 'resources', label: `Resources (${resources.length})` },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Header */}
      <div className="card-elevated" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <Link to={`/projects/${project._id}`} style={{ fontSize: '0.875rem', fontWeight: 600 }}>
              ← Project Details
            </Link>
            <StatusBadge status={project.status} />
          </div>
          <h1 style={{ fontSize: '1.625rem', margin: 0 }}>{project.title} — Team Workspace</h1>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setTaskModalOpen(true)}>
            <Plus size={15} /> Add Task
          </button>
          {isOrganizer && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCreateOpen(true)}>
              <Plus size={15} /> Add Milestone
            </button>
          )}
          {isOrganizer && project.status !== 'completed' && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setCompleteOpen(true)}>
              <CheckCircle2 size={15} /> Mark Completed
            </button>
          )}
        </div>
      </div>

      {/* Workspace Tabs */}
      <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: tab === t.id ? '2px solid var(--color-forest-sage)' : '2px solid transparent',
              padding: '10px 0',
              fontWeight: 600,
              fontSize: '0.875rem',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              color: tab === t.id ? 'var(--color-deep-forest)' : 'var(--color-text-secondary)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid-2">
          <div className="card-elevated">
            <h2 style={{ fontSize: '1.125rem', marginBottom: '10px' }}>Project Progress</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '8px' }}>
              <span>Milestones completed</span>
              <strong>{progress.completed} of {progress.total} ({progress.percent}%)</strong>
            </div>
            <div style={{ height: '10px', backgroundColor: 'var(--surface-soft)', borderRadius: '9999px', overflow: 'hidden', marginBottom: '16px' }}>
              <div
                style={{
                  height: '100%',
                  width: `${progress.percent}%`,
                  backgroundColor: 'var(--color-forest-sage)',
                  transition: 'width 350ms var(--ease-smooth)',
                }}
              />
            </div>
            <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>{project.description}</p>
          </div>

          <div className="card-elevated">
            <h2 style={{ fontSize: '1.125rem', marginBottom: '10px' }}>Workspace Summary</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
              <div>Active team members: <strong>{teamMembers.length} / {project.teamSize}</strong></div>
              <div>Open tasks: <strong>{tasks.filter((t) => t.status !== 'done').length}</strong></div>
              <div>Shared resources: <strong>{resources.length}</strong></div>
              <div>Recent updates: <strong>{updates.length}</strong></div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: TEAM */}
      {tab === 'team' && (
        <section className="card-elevated">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Team Members ({teamMembers.length}/{project.teamSize})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {teamMembers.map((member) => (
              <div
                key={member._id}
                className="card"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}
              >
                <div>
                  <Link to={`/users/${member.userId._id}`} style={{ fontWeight: 600 }}>
                    {member.userId.name}
                  </Link>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                    <span className="badge badge-sage">{member.projectRole || member.role}</span>
                    {member.contributionSummary && (
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                        {member.contributionSummary}
                      </span>
                    )}
                  </div>
                </div>
                {isOrganizer && member.role !== 'organizer' && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleRemoveMember(member.userId._id, member.userId.name)}
                  >
                    <UserMinus size={15} /> Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB: TASKS */}
      {tab === 'tasks' && (
        <section className="card-elevated">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Tasks</h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <label style={{ fontSize: '0.8125rem', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input type="checkbox" checked={tOnlyMine} onChange={(e) => setTOnlyMine(e.target.checked)} />
                Assigned to me
              </label>
              <select
                className="select"
                style={{ width: 'auto', height: '34px', fontSize: '0.8125rem' }}
                value={tFilterStatus}
                onChange={(e) => setTFilterStatus(e.target.value as TaskStatus | '')}
              >
                <option value="">All Statuses</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
              <select
                className="select"
                style={{ width: 'auto', height: '34px', fontSize: '0.8125rem' }}
                value={tFilterMember}
                onChange={(e) => setTFilterMember(e.target.value)}
              >
                <option value="">All Members</option>
                {teamMembers.map((m) => (
                  <option key={m.userId._id} value={m.userId._id}>{m.userId.name}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
              <p style={{ marginBottom: '10px' }}>No tasks match the current filter.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setTaskModalOpen(true)}>
                Create Task
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredTasks.map((t) => {
                const canUpdate = isOrganizer || !t.assigneeId || (user && t.assigneeId._id === user.id);
                return (
                  <div key={t._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <strong>{t.title}</strong>
                        <StatusBadge status={t.priority} />
                        <StatusBadge status={t.status} />
                      </div>
                      {t.description && <p style={{ fontSize: '0.84rem', marginBottom: '4px' }}>{t.description}</p>}
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        Assignee: <strong>{t.assigneeId ? t.assigneeId.name : 'Unassigned'}</strong>
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {canUpdate && (
                        <select
                          className="select"
                          style={{ width: 'auto', height: '32px', fontSize: '0.8rem' }}
                          value={t.status}
                          onChange={(e) => handleTaskStatus(t._id, e.target.value as TaskStatus)}
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      )}
                      {isOrganizer && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteTask(t._id)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: MILESTONES */}
      {tab === 'milestones' && (
        <section className="card-elevated">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Milestones ({progress.percent}% complete)</h2>
            {isOrganizer && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
                <Plus size={14} /> Add Milestone
              </button>
            )}
          </div>
          {milestones.length === 0 ? (
            <p style={{ marginBottom: 0 }}>No milestones created yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {milestones.map((m) => {
                const isAssignee = Boolean(user && m.assigneeId?._id === user.id);
                const canUpdate = isOrganizer || isAssignee;
                return (
                  <div key={m._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                        <strong>{m.title}</strong>
                        <StatusBadge status={m.status} />
                      </div>
                      {m.description && <p style={{ fontSize: '0.84rem', marginBottom: '4px' }}>{m.description}</p>}
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        Lead: {m.assigneeId ? m.assigneeId.name : 'Unassigned'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {canUpdate && (
                        <select
                          className="select"
                          style={{ width: 'auto', height: '32px', fontSize: '0.8rem' }}
                          value={m.status}
                          onChange={(e) => handleMilestoneStatus(m._id, e.target.value as MilestoneStatus)}
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      )}
                      {isOrganizer && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteMilestone(m._id)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: DISCUSSIONS */}
      {tab === 'discussions' && (
        <section className="card-elevated">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>Discussions & Team Updates</h2>
          <form onSubmit={handlePostUpdate} style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
            <input
              type="text"
              className="input"
              value={updateText}
              onChange={(e) => setUpdateText(e.target.value)}
              placeholder="Post an announcement, progress update, or discussion note..."
            />
            <button type="submit" className="btn btn-primary" disabled={!updateText.trim()}>
              Post
            </button>
          </form>
          {updates.length === 0 ? (
            <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>No updates posted yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {updates.map((u) => (
                <div key={u._id} className="card" style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '4px' }}>
                    <strong>{u.authorId.name}</strong>
                    <span style={{ color: 'var(--text-secondary)' }}>{new Date(u.createdAt).toLocaleString()}</span>
                  </div>
                  <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>{u.content}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: RESOURCES */}
      {tab === 'resources' && (
        <section className="card-elevated">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '2px' }}>Project Resources</h2>
              <p style={{ fontSize: '0.84rem', marginBottom: 0 }}>
                Link your GitHub repositories, Figma files, docs, and live demos.
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setResModalOpen(true)}>
              <Plus size={14} /> Add Resource
            </button>
          </div>
          {resources.length === 0 ? (
            <p style={{ marginBottom: 0 }}>No external resource links added yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {resources.map((r) => (
                <div key={r._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <div>
                    <span className="badge badge-sage" style={{ marginRight: '8px' }}>{r.type}</span>
                    <a href={r.url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                      {r.title} <ExternalLink size={12} />
                    </a>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteResource(r._id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Create Task Modal */}
      <Modal isOpen={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Create Task">
        <form onSubmit={handleCreateTask}>
          <div className="field">
            <label className="label" htmlFor="tk-title">Task Title</label>
            <input id="tk-title" type="text" className="input" required minLength={3} value={tTitle} onChange={(e) => setTTitle(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="tk-desc">Description (optional)</label>
            <textarea id="tk-desc" className="textarea" value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="field">
              <label className="label" htmlFor="tk-prio">Priority</label>
              <select id="tk-prio" className="select" value={tPriority} onChange={(e) => setTPriority(e.target.value as TaskPriority)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="tk-ass">Assign To</label>
              <select id="tk-ass" className="select" value={tAssignee} onChange={(e) => setTAssignee(e.target.value)}>
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.userId._id} value={m.userId._id}>{m.userId.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setTaskModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Task</button>
          </div>
        </form>
      </Modal>

      {/* Create Milestone Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Milestone">
        <form onSubmit={handleCreateMilestone}>
          <div className="field">
            <label className="label" htmlFor="ms-title">Milestone Title</label>
            <input id="ms-title" type="text" className="input" required minLength={3} value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="ms-desc">Description (optional)</label>
            <textarea id="ms-desc" className="textarea" value={mDesc} onChange={(e) => setMDesc(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="ms-ass">Lead Member</label>
            <select id="ms-ass" className="select" value={mAssignee} onChange={(e) => setMAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {teamMembers.map((m) => (
                <option key={m.userId._id} value={m.userId._id}>{m.userId.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Milestone</button>
          </div>
        </form>
      </Modal>

      {/* Add Resource Modal */}
      <Modal isOpen={resModalOpen} onClose={() => setResModalOpen(false)} title="Add Resource Link">
        <form onSubmit={handleAddResource}>
          <div className="field">
            <label className="label" htmlFor="res-title">Title</label>
            <input id="res-title" type="text" className="input" required value={rTitle} onChange={(e) => setRTitle(e.target.value)} placeholder="e.g. Figma Design System" />
          </div>
          <div className="field">
            <label className="label" htmlFor="res-type">Type</label>
            <select id="res-type" className="select" value={rType} onChange={(e) => setRType(e.target.value as ResourceType)}>
              <option value="github">GitHub</option>
              <option value="figma">Figma</option>
              <option value="docs">Documentation</option>
              <option value="demo">Live Demo</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="res-url">URL</label>
            <input id="res-url" type="url" className="input" required value={rUrl} onChange={(e) => setRUrl(e.target.value)} placeholder="https://..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setResModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add Link</button>
          </div>
        </form>
      </Modal>

      {/* Complete Project Modal */}
      <Modal isOpen={completeOpen} onClose={() => setCompleteOpen(false)} title="Complete Project & Showcase">
        <form onSubmit={handleCompleteProject}>
          <div className="field">
            <label className="label" htmlFor="comp-sum">Outcome Summary</label>
            <textarea id="comp-sum" className="textarea" required value={outcomeSummary} onChange={(e) => setOutcomeSummary(e.target.value)} placeholder="What did your team build and accomplish?" />
          </div>
          <div className="field">
            <label className="label" htmlFor="comp-url">Live Demo / Repository URL</label>
            <input id="comp-url" type="url" className="input" value={outcomeUrl} onChange={(e) => setOutcomeUrl(e.target.value)} placeholder="https://..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setCompleteOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Complete & Showcase</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
