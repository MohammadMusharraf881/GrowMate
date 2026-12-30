import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { Modal } from './Modal';
import { ApiError, invitationsApi, usersApi } from '../services/api';
import type { Project, UserSummary } from '../types';

interface InviteToProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  collaborator: UserSummary | null;
  onSuccess?: (projectTitle: string) => void;
}

export function InviteToProjectModal({
  isOpen,
  onClose,
  collaborator,
  onSuccess,
}: InviteToProjectModalProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setMessage('');
    setLoadingProjects(true);
    usersApi
      .getMyProjects()
      .then((res) => {
        const eligible = res.data.projects.filter(
          (p) =>
            p.myRole === 'organizer' &&
            p.status !== 'completed' &&
            p.recruitmentStatus === 'open' &&
            p.activeMemberCount < p.teamSize
        );
        setProjects(eligible);
        if (eligible.length > 0) {
          setSelectedProjectId(eligible[0]._id);
          const firstRole = eligible[0].requiredRoles?.[0]?.title || 'Contributor';
          setRoleTitle(firstRole);
        } else {
          setSelectedProjectId('');
          setRoleTitle('');
        }
      })
      .catch(() => {
        setError('Could not load your open projects.');
      })
      .finally(() => setLoadingProjects(false));
  }, [isOpen]);

  const selectedProject = useMemo(
    () => projects.find((p) => p._id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const handleProjectChange = (projectId: string) => {
    setSelectedProjectId(projectId);
    const proj = projects.find((p) => p._id === projectId);
    setRoleTitle(proj?.requiredRoles?.[0]?.title || 'Contributor');
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!collaborator || !selectedProject) return;
    setError('');
    setSubmitting(true);
    try {
      await invitationsApi.send({
        projectId: selectedProject._id,
        inviteeId: collaborator._id,
        roleTitle: roleTitle.trim() || 'Contributor',
        message: message.trim(),
      });
      onSuccess?.(selectedProject.title);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={collaborator ? `Invite ${collaborator.name} to a Project` : 'Invite to Project'}
    >
      {loadingProjects ? (
        <div className="skeleton" style={{ height: '180px' }} />
      ) : projects.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <p style={{ margin: 0 }}>
            You don&apos;t have any open projects accepting collaborators right now. Publish a
            project or reopen recruitment on an existing one to send invitations.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Close
            </button>
            <Link to="/projects/new" className="btn btn-primary btn-sm" onClick={onClose}>
              Create Project
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </div>
          )}

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="inv-project">
              Select Project
            </label>
            <select
              id="inv-project"
              className="select"
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} ({p.activeMemberCount}/{p.teamSize} members)
                </option>
              ))}
            </select>
          </div>

          {selectedProject && (
            <div
              className="card-tinted"
              style={{ padding: '12px 14px', fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: '6px' }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <span className="badge badge-success">Recruitment: {selectedProject.recruitmentStatus}</span>
                {selectedProject.collaborationType && (
                  <span className="badge badge-sage">
                    {selectedProject.collaborationType.replace(/_/g, ' ')}
                  </span>
                )}
                {selectedProject.weeklyCommitment && (
                  <span className="badge badge-warm">{selectedProject.weeklyCommitment}</span>
                )}
              </div>
              {selectedProject.requiredSkills && selectedProject.requiredSkills.length > 0 && (
                <div>
                  <strong style={{ color: 'var(--color-text-primary)' }}>Required skills: </strong>
                  <span>{selectedProject.requiredSkills.join(', ')}</span>
                </div>
              )}
            </div>
          )}

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="inv-role">
              Role
            </label>
            {selectedProject?.requiredRoles && selectedProject.requiredRoles.length > 0 ? (
              <select
                id="inv-role"
                className="select"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
              >
                {selectedProject.requiredRoles.map((r) => (
                  <option key={r.title} value={r.title}>
                    {r.title} ({r.count} spot{r.count > 1 ? 's' : ''})
                  </option>
                ))}
                <option value="Contributor">General Contributor</option>
              </select>
            ) : (
              <input
                id="inv-role"
                type="text"
                className="input"
                required
                minLength={2}
                maxLength={60}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Frontend Developer"
              />
            )}
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="inv-msg">
              Personal Invitation Message
            </label>
            <textarea
              id="inv-msg"
              className="textarea"
              required
              minLength={10}
              maxLength={1200}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Explain what you're building and why their skills would be a great fit..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={15} />
              {submitting ? 'Sending...' : 'Send Invitation'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
