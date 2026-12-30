import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Inbox, Send, X } from 'lucide-react';
import { ApiError, invitationsApi } from '../services/api';
import type { InvitationStatus, ProjectInvitation } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export function InvitationsPage() {
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [statusFilter, setStatusFilter] = useState<InvitationStatus | ''>('');
  const [received, setReceived] = useState<ProjectInvitation[]>([]);
  const [sent, setSent] = useState<ProjectInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [recRes, sentRes] = await Promise.all([
        invitationsApi.listReceived(statusFilter),
        invitationsApi.listSent(statusFilter),
      ]);
      setReceived(recRes.data.invitations);
      setSent(sentRes.data.invitations);
    } catch {
      setError('Could not load invitations. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = async (
    id: string,
    action: 'accept' | 'decline' | 'withdraw'
  ) => {
    setBusyId(id);
    setError('');
    setFeedback('');
    try {
      if (action === 'accept') {
        await invitationsApi.accept(id);
        setFeedback('Invitation accepted! You are now part of the project team.');
      } else if (action === 'decline') {
        await invitationsApi.decline(id);
        setFeedback('Invitation declined.');
      } else {
        await invitationsApi.withdraw(id);
        setFeedback('Invitation withdrawn.');
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Action failed. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const activeList = tab === 'received' ? received : sent;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>Project Invitations</h1>
          <p style={{ marginBottom: 0 }}>
            Manage invitations you&apos;ve received from project owners and invitations you&apos;ve sent.
          </p>
        </div>
        <Link to="/collaborators" className="btn btn-outline btn-sm">
          Find Collaborators
        </Link>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: 0 }}>
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
          {error}
        </div>
      )}

      {/* Tabs + Status Filter */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: '10px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'received' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('received')}
          >
            <Inbox size={15} />
            Received ({received.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'sent' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('sent')}
          >
            <Send size={15} />
            Sent ({sent.length})
          </button>
        </div>

        <select
          className="select"
          aria-label="Filter invitations by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as InvitationStatus | '')}
          style={{ width: 'auto', minWidth: '160px' }}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="declined">Declined</option>
          <option value="withdrawn">Withdrawn</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="skeleton" style={{ height: '140px' }} />
          <div className="skeleton" style={{ height: '140px' }} />
        </div>
      ) : activeList.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h3>
            {tab === 'received'
              ? 'No project invitations received yet'
              : 'No invitations sent yet'}
          </h3>
          <p style={{ marginBottom: '16px' }}>
            {tab === 'received'
              ? 'Keep your skills and availability updated so project owners can find you.'
              : 'Search for skilled collaborators and invite them to join your open projects.'}
          </p>
          <Link
            to={tab === 'received' ? '/profile' : '/collaborators'}
            className="btn btn-primary btn-sm"
          >
            {tab === 'received' ? 'Update Profile' : 'Find Collaborators'}
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {activeList.map((inv) => {
            const proj = inv.projectId;
            const otherUser = tab === 'received' ? inv.inviterId : inv.inviteeId;
            const isBusy = busyId === inv._id;

            return (
              <div
                key={inv._id}
                className="card-elevated"
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Link
                        to={`/projects/${proj._id}`}
                        style={{ fontWeight: 700, fontSize: '1.0625rem' }}
                      >
                        {proj.title}
                      </Link>
                      <span className="badge badge-sage">Role: {inv.roleTitle}</span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <p style={{ fontSize: '0.84rem', marginTop: '4px', marginBottom: 0 }}>
                      {tab === 'received' ? 'Invited by ' : 'Sent to '}
                      <Link to={`/users/${otherUser._id}`} style={{ fontWeight: 600 }}>
                        {otherUser.name}
                      </Link>{' '}
                      · {new Date(inv.createdAt).toLocaleDateString()}
                      {proj.collaborationType && (
                        <> · {proj.collaborationType.replace(/_/g, ' ')}</>
                      )}
                      {proj.weeklyCommitment && <> · {proj.weeklyCommitment}</>}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {tab === 'received' && inv.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy}
                          onClick={() => handleAction(inv._id, 'accept')}
                        >
                          <Check size={15} />
                          {isBusy ? 'Processing...' : 'Accept Invitation'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={isBusy}
                          onClick={() => handleAction(inv._id, 'decline')}
                        >
                          <X size={15} />
                          Decline
                        </button>
                      </>
                    )}
                    {tab === 'sent' && inv.status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={isBusy}
                        onClick={() => handleAction(inv._id, 'withdraw')}
                      >
                        {isBusy ? 'Withdrawing...' : 'Withdraw Invitation'}
                      </button>
                    )}
                    {inv.status === 'accepted' && (
                      <Link
                        to={`/projects/${proj._id}/workspace`}
                        className="btn btn-secondary btn-sm"
                      >
                        Open Workspace
                      </Link>
                    )}
                  </div>
                </div>

                {proj.description && (
                  <p
                    style={{
                      fontSize: '0.875rem',
                      color: 'var(--color-text-secondary)',
                      margin: 0,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {proj.description}
                  </p>
                )}

                <div
                  className="card-tinted"
                  style={{ padding: '10px 14px', fontSize: '0.875rem', margin: 0 }}
                >
                  <strong style={{ color: 'var(--color-deep-forest)' }}>Message: </strong>
                  {inv.message}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
