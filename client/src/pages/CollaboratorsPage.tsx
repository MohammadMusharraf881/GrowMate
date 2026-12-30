import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, RotateCcw, Search, Star, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { collaboratorsApi } from '../services/api';
import type { CollaboratorSort, ExperienceLevel, PaginationMeta, UserSummary } from '../types';
import { InviteToProjectModal } from '../components/InviteToProjectModal';

export function CollaboratorsPage() {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState<UserSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState('');

  const [q, setQ] = useState('');
  const [skill, setSkill] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>('');
  const [availability, setAvailability] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<CollaboratorSort>('relevance');
  const [page, setPage] = useState(1);

  const [inviteTarget, setInviteTarget] = useState<UserSummary | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await collaboratorsApi.search({
        q,
        skill,
        experienceLevel,
        availability,
        category,
        sort,
        page,
        limit: 12,
      });
      setUsers(res.data);
      setMeta(res.meta);
    } catch {
      setError('Could not load collaborators. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [q, skill, experienceLevel, availability, category, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleResetFilters = () => {
    setQ('');
    setSkill('');
    setExperienceLevel('');
    setAvailability('');
    setCategory('');
    setSort('relevance');
    setPage(1);
  };

  const handleInviteClick = (target: UserSummary) => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    setInviteFeedback('');
    setInviteTarget(target);
  };

  const hasFilters = Boolean(q || skill || experienceLevel || availability || category || sort !== 'relevance');

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>
            Find people who can build with you.
          </h1>
          <p style={{ marginBottom: 0 }}>
            Discover developers, designers, creators and collaborators who can bring your project to life.
          </p>
        </div>
        {currentUser && (
          <Link to="/invitations" className="btn btn-outline btn-sm">
            Manage Invitations
          </Link>
        )}
      </div>

      {inviteFeedback && (
        <div className="alert alert-success" role="status" style={{ marginBottom: '18px' }}>
          {inviteFeedback}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="card" style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div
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
              placeholder="Search skills, technologies or people..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <input
            type="text"
            className="input"
            placeholder="Skills (e.g. React Node.js)"
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              setPage(1);
            }}
          />

          <select
            className="select"
            aria-label="Experience level"
            value={experienceLevel}
            onChange={(e) => {
              setExperienceLevel(e.target.value as ExperienceLevel | '');
              setPage(1);
            }}
          >
            <option value="">All Experience Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <input
            type="text"
            className="input"
            placeholder="Availability (e.g. weekends, 10 hrs)"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
          />

          <input
            type="text"
            className="input"
            placeholder="Interest / Category (e.g. AI, Web)"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          />

          <select
            className="select"
            aria-label="Sort collaborators"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as CollaboratorSort);
              setPage(1);
            }}
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="rating">Sort: Highest Rating</option>
            <option value="collaborations">Sort: Most Collaborations</option>
            <option value="recent">Sort: Recently Active</option>
          </select>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: '0.84rem',
            color: 'var(--color-text-secondary)',
          }}
        >
          <span>
            {loading
              ? 'Searching collaborators...'
              : `${meta.total} collaborator${meta.total === 1 ? '' : 's'} found`}
          </span>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetFilters}>
              <RotateCcw size={14} />
              Reset Filters
            </button>
          )}
        </div>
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
          <div className="skeleton" style={{ height: '250px' }} />
          <div className="skeleton" style={{ height: '250px' }} />
          <div className="skeleton" style={{ height: '250px' }} />
        </div>
      ) : users.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h3>No matching collaborators found</h3>
          <p style={{ marginBottom: '16px' }}>
            Try adjusting your skill keywords, experience level, or availability filters.
          </p>
          {hasFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid-projects">
            {users.map((u) => {
              const hasReviews = (u.reviewCount ?? 0) > 0 && u.averageRating != null;
              return (
                <div
                  key={u._id}
                  className="card-elevated"
                  style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {u.avatarUrl ? (
                        <img
                          src={u.avatarUrl}
                          alt={u.name}
                          style={{ width: '42px', height: '42px', borderRadius: '9999px', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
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
                      <div>
                        <Link to={`/users/${u._id}`} style={{ fontWeight: 700, fontSize: '1.0625rem' }}>
                          {u.name}
                        </Link>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {hasReviews ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 600, color: 'var(--color-deep-forest)' }}>
                              <Star size={13} fill="currentColor" />
                              {u.averageRating} ({u.reviewCount} review{u.reviewCount === 1 ? '' : 's'})
                            </span>
                          ) : (
                            <span>New to GrowMate · No reviews yet</span>
                          )}
                          <span>· {u.completedCollaborations ?? 0} completed</span>
                        </div>
                      </div>
                    </div>
                    {u.experienceLevel && <span className="badge badge-sage">{u.experienceLevel}</span>}
                  </div>

                  {u.bio && (
                    <p
                      style={{
                        fontSize: '0.875rem',
                        marginBottom: 0,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {u.bio}
                    </p>
                  )}

                  {u.preferredRoles && u.preferredRoles.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {u.preferredRoles.slice(0, 3).map((r) => (
                        <span key={r} className="badge badge-success">
                          {r}
                        </span>
                      ))}
                    </div>
                  )}

                  {u.skills && u.skills.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {u.skills.slice(0, 5).map((s) => (
                        <span key={s} className="skill-chip">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                    <span>{u.availability || 'Availability not specified'}</span>
                    {u.portfolioUrl && (
                      <a href={u.portfolioUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        Portfolio <ExternalLink size={11} />
                      </a>
                    )}
                    {u.githubUrl && (
                      <a href={u.githubUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        GitHub <ExternalLink size={11} />
                      </a>
                    )}
                    {u.linkedinUrl && (
                      <a href={u.linkedinUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        LinkedIn <ExternalLink size={11} />
                      </a>
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '10px',
                      borderTop: '1px solid var(--color-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Link to={`/users/${u._id}`} className="btn btn-secondary btn-sm">
                      View Profile
                    </Link>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleInviteClick(u)}
                    >
                      <UserPlus size={14} />
                      Invite to Project
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {meta.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '28px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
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

      <InviteToProjectModal
        isOpen={Boolean(inviteTarget)}
        onClose={() => setInviteTarget(null)}
        collaborator={inviteTarget}
        onSuccess={(projectTitle) =>
          setInviteFeedback(`Invitation sent to ${inviteTarget?.name} for "${projectTitle}".`)
        }
      />
    </div>
  );
}
