import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiError, usersApi } from '../services/api';
import { Modal } from '../components/Modal';

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleOpenDelete = () => {
    setPassword('');
    setConfirmed(false);
    setError('');
    setDeleteModalOpen(true);
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirmed || !password) return;
    setDeleting(true);
    setError('');
    try {
      await usersApi.deleteMe(password);
      setUser(null);
      setDeleteModalOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete your account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Account Settings</h1>
          <p style={{ marginBottom: 0 }}>Manage your GrowMate account and collaboration profile.</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Name:</strong> {user?.name}
          </div>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Email:</strong> {user?.email}
          </div>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Experience Level:</strong> {user?.experienceLevel}
          </div>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Role:</strong> {user?.role ?? 'user'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/profile" className="btn btn-primary btn-sm">
            Edit Profile &amp; Links
          </Link>
          <Link to="/dashboard" className="btn btn-secondary btn-sm">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Danger Zone */}
      <section
        className="card-elevated"
        style={{
          border: '1px solid var(--color-error)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-error)' }}>
          <AlertTriangle size={20} />
          <h2 style={{ fontSize: '1.25rem', margin: 0, color: 'var(--color-error)' }}>
            Danger Zone — Delete My Account
          </h2>
        </div>

        <p style={{ margin: 0, fontSize: '0.9rem' }}>
          Deleting your account is <strong>permanent and cannot be undone</strong>. Once deleted,
          you will be signed out immediately and will not be able to log back in.
        </p>

        <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.84rem', color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <li>Your personal profile details, links, skills, and saved projects are permanently erased and anonymized.</li>
          <li>Your active team memberships are removed, pending applications are deleted, and pending invitations are withdrawn.</li>
          <li>Tasks and milestones assigned to you are unassigned while preserving project history; historical reviews are anonymized.</li>
          <li>Multi-member projects you own will transfer ownership to another active teammate. Solo projects with no other teammates must be deleted or have a teammate added first.</li>
        </ul>

        <div>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleOpenDelete}>
            <Trash2 size={14} />
            Delete Account
          </button>
        </div>
      </section>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => !deleting && setDeleteModalOpen(false)}
        title="Delete Your GrowMate Account"
      >
        <form onSubmit={handleDeleteAccount} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </div>
          )}

          <p style={{ margin: 0, fontSize: '0.875rem' }}>
            This operation is <strong>permanent and irreversible</strong>. Please enter your
            current password to confirm account deletion.
          </p>

          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="del-password">
              Current Password
            </label>
            <input
              id="del-password"
              type="password"
              className="input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            <span>I understand that deleting my account is permanent and cannot be undone.</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={deleting}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-danger btn-sm"
              disabled={!confirmed || !password || deleting}
            >
              {deleting ? 'Deleting Account...' : 'Confirm Permanent Deletion'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
