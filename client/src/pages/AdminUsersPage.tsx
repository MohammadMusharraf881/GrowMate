import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search, Shield, Trash2, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiError, adminApi } from '../services/api';
import type { AdminStats, AdminUserItem, PaginationMeta, User, UserRole } from '../types';
import { Modal } from '../components/Modal';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [q, setQ] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);

  const [detailUser, setDetailUser] = useState<{
    user: User;
    activity: { ownedProjectsCount: number; activeMembershipsCount: number; reviewsCount: number };
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    if (currentUser?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listUsers({ q, role, sort, page, limit: 10 });
      setStats(res.data.stats);
      setUsers(res.data.users);
      setMeta(res.data.meta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.role, q, role, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  if (currentUser?.role !== 'admin') {
    return (
      <div className="card-elevated" style={{ maxWidth: '560px', margin: '0 auto', textAlign: 'center', padding: '40px 24px' }}>
        <Shield size={28} style={{ color: 'var(--color-error)', marginBottom: '10px' }} />
        <h2>Administrator Access Required</h2>
        <p style={{ marginBottom: '16px' }}>
          You do not have permission to view User Management.
        </p>
        <Link to="/dashboard" className="btn btn-secondary btn-sm">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const handleViewDetails = async (userId: string) => {
    setDetailLoading(true);
    setDetailUser(null);
    try {
      const res = await adminApi.getUser(userId);
      setDetailUser(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load user details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const openDeleteDialog = (u: AdminUserItem) => {
    setDeleteTarget(u);
    setConfirmChecked(false);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !confirmChecked) return;
    setDeleting(true);
    setDeleteError('');
    setFeedback('');
    try {
      await adminApi.deleteUser(deleteTarget.id);
      setFeedback(`User "${deleteTarget.name}" (${deleteTarget.email}) has been permanently deleted.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Failed to delete user.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <span className="badge badge-sage" style={{ marginBottom: '6px' }}>
            <Shield size={12} style={{ marginRight: '4px' }} />
            Admin Panel
          </span>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>User Management</h1>
          <p style={{ marginBottom: 0 }}>
            Inspect registered GrowMate accounts, view activity, and manage account deletions.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: 0 }}>
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
          {error}{' '}
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {/* Admin Statistics */}
      {stats && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '14px',
          }}
        >
          {[
            { label: 'Total Users', value: stats.totalUsers },
            { label: 'Active Users', value: stats.activeUsers },
            { label: 'Administrators', value: stats.adminCount },
            { label: 'New (Last 7 Days)', value: stats.recentUsers },
          ].map((stat) => (
            <div key={stat.label} className="card-elevated" style={{ padding: '18px 20px' }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>
                {stat.label}
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--color-deep-forest)' }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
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
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: '36px' }}
            placeholder="Search name or email..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="select"
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as UserRole | '');
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Administrator</option>
        </select>

        <select
          className="select"
          aria-label="Sort by registration date"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as 'newest' | 'oldest');
            setPage(1);
          }}
        >
          <option value="newest">Newest Registered</option>
          <option value="oldest">Oldest Registered</option>
        </select>
      </div>

      {/* User Table */}
      {loading ? (
        <div className="skeleton" style={{ height: '260px' }} />
      ) : users.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <Users size={26} style={{ color: 'var(--color-forest-sage)', marginBottom: '8px' }} />
          <h3>No matching users found</h3>
          <p style={{ marginBottom: 0 }}>Try adjusting your search or role filter.</p>
        </div>
      ) : (
        <div className="card-elevated" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-warm-ivory)' }}>
                <th style={{ padding: '12px 16px' }}>User</th>
                <th style={{ padding: '12px 16px' }}>Email</th>
                <th style={{ padding: '12px 16px' }}>Role</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px' }}>Joined</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {u.avatarUrl ? (
                        <img
                          src={u.avatarUrl}
                          alt={u.name}
                          style={{ width: '32px', height: '32px', borderRadius: '9999px', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '9999px',
                            backgroundColor: 'var(--color-pale-sage)',
                            color: 'var(--color-deep-forest)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span style={{ fontWeight: 600 }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--color-text-secondary)' }}>{u.email}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className={`badge ${u.role === 'admin' ? 'badge-forest' : 'badge-sage'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span className={`badge ${u.accountStatus === 'active' ? 'badge-success' : 'badge-warning'}`}>
                      {u.accountStatus}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--color-text-secondary)' }}>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleViewDetails(u.id)}
                        title="View user details"
                      >
                        <Eye size={14} />
                        Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={u.id === currentUser.id}
                        onClick={() => openDeleteDialog(u)}
                        title={
                          u.id === currentUser.id
                            ? 'Use Account Settings to delete your own account'
                            : 'Delete user account'
                        }
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            Page {meta.page} of {meta.totalPages} ({meta.total} users)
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

      {/* View User Details Modal */}
      <Modal
        isOpen={detailLoading || Boolean(detailUser)}
        onClose={() => {
          setDetailUser(null);
          setDetailLoading(false);
        }}
        title={detailUser ? detailUser.user.name : 'User Details'}
      >
        {detailLoading ? (
          <div className="skeleton" style={{ height: '140px' }} />
        ) : detailUser ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.9rem' }}>
            <div><strong>Email:</strong> {detailUser.user.email}</div>
            <div><strong>Role:</strong> {detailUser.user.role ?? 'user'}</div>
            <div><strong>Account Status:</strong> {detailUser.user.accountStatus ?? 'active'}</div>
            <div><strong>Experience Level:</strong> {detailUser.user.experienceLevel}</div>
            <div><strong>Bio:</strong> {detailUser.user.bio || 'Not provided'}</div>
            <div>
              <strong>Activity:</strong> {detailUser.activity.ownedProjectsCount} owned projects ·{' '}
              {detailUser.activity.activeMembershipsCount} active memberships ·{' '}
              {detailUser.activity.reviewsCount} reviews
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <Link to={`/users/${detailUser.user.id}`} className="btn btn-outline btn-sm">
                Open Public Profile
              </Link>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setDetailUser(null)}
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Admin Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Confirm Permanent Account Deletion"
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {deleteError && (
              <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
                {deleteError}
              </div>
            )}
            <p style={{ margin: 0, fontSize: '0.92rem' }}>
              You are about to permanently delete the account for{' '}
              <strong>{deleteTarget.name}</strong> ({deleteTarget.email}).
            </p>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
              This will revoke all active sessions, anonymize personal profile data, remove team
              memberships, unassign tasks/milestones, and safely transfer ownership of any
              multi-member projects. Projects with no other active members will block deletion until
              resolved.
            </p>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
              />
              <span>I confirm permanent deletion of {deleteTarget.name}&apos;s account.</span>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={!confirmChecked || deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Deleting...' : 'Permanently Delete User'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
