import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Flag, Star, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiError, reviewsApi, usersApi } from '../services/api';
import type {
  ExperienceLevel,
  Project,
  ReviewItem,
  ReviewStats,
  User,
  UserContribution,
} from '../types';
import { TagInput } from '../components/TagInput';
import { ProjectCard } from '../components/ProjectCard';
import { InviteToProjectModal } from '../components/InviteToProjectModal';

export function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser, setUser: setCurrentUser } = useAuth();
  const navigate = useNavigate();

  const targetId = id || currentUser?.id;
  const isOwnProfile = Boolean(currentUser && targetId === currentUser.id);

  const [profile, setProfile] = useState<User | null>(null);
  const [createdProjects, setCreatedProjects] = useState<Project[]>([]);
  const [contributions, setContributions] = useState<UserContribution[]>([]);
  const [completedCollaborations, setCompletedCollaborations] = useState(0);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('beginner');
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [preferredRoles, setPreferredRoles] = useState<string[]>([]);
  const [availability, setAvailability] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!targetId) return;
    setLoading(true);
    Promise.all([usersApi.getProfile(targetId), reviewsApi.getForUser(targetId)])
      .then(([res, revRes]) => {
        const u = res.data.user;
        setProfile(u);
        setCreatedProjects(res.data.createdProjects);
        setContributions(res.data.contributions ?? []);
        setCompletedCollaborations(res.data.completedCollaborations ?? 0);
        setReviews(revRes.data.reviews);
        setReviewStats(revRes.data.stats);
        setName(u.name);
        setAvatarUrl(u.avatarUrl || '');
        setBio(u.bio || '');
        setExperienceLevel(u.experienceLevel);
        setSkills(u.skills);
        setInterests(u.interests);
        setPreferredRoles(u.preferredRoles || []);
        setAvailability(u.availability || '');
        setPortfolioUrl(u.portfolioUrl || '');
        setGithubUrl(u.githubUrl || '');
        setLinkedinUrl(u.linkedinUrl || '');
      })
      .catch(() => setError('Could not load profile'))
      .finally(() => setLoading(false));
  }, [targetId]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const res = await usersApi.updateMe({
        name,
        avatarUrl,
        bio,
        experienceLevel,
        skills,
        interests,
        preferredRoles,
        availability,
        portfolioUrl,
        githubUrl,
        linkedinUrl,
      });
      setProfile(res.data.user);
      setCurrentUser(res.data.user);
      setEditing(false);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="skeleton" style={{ height: '280px' }} />;
  if (!profile) return <div className="alert alert-error">{error || 'Profile not found'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <section className="card-elevated">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                style={{ width: '64px', height: '64px', borderRadius: '9999px', objectFit: 'cover', border: '1px solid var(--border-subtle)' }}
              />
            ) : (
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--color-pale-sage)',
                  color: 'var(--color-deep-forest)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 700,
                  fontSize: '1.25rem',
                }}
              >
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 style={{ fontSize: '1.625rem', marginBottom: '4px' }}>{profile.name}</h1>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="badge badge-sage">{profile.experienceLevel}</span>
                {profile.availability && <span className="badge badge-sage">{profile.availability}</span>}
                <span className="badge badge-warm">
                  {completedCollaborations} completed collaboration{completedCollaborations === 1 ? '' : 's'}
                </span>
                {reviewStats && reviewStats.reviewCount > 0 && reviewStats.averageRating != null ? (
                  <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Star size={12} fill="currentColor" />
                    {reviewStats.averageRating} ({reviewStats.reviewCount} review{reviewStats.reviewCount === 1 ? '' : 's'})
                  </span>
                ) : (
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                    New to GrowMate · No reviews yet
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {isOwnProfile && !editing && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>
                Edit Profile
              </button>
            )}
            {!isOwnProfile && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (!currentUser) {
                    navigate('/login');
                    return;
                  }
                  setInviteOpen(true);
                }}
              >
                <UserPlus size={14} />
                Invite to Project
              </button>
            )}
          </div>
        </div>

        {!editing ? (
          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ marginBottom: 0 }}>{profile.bio || 'No introduction added yet.'}</p>

            {(profile.githubUrl || profile.portfolioUrl || profile.linkedinUrl) && (
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '0.875rem' }}>
                {profile.githubUrl && (
                  <a href={profile.githubUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    GitHub <ExternalLink size={12} />
                  </a>
                )}
                {profile.portfolioUrl && (
                  <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    Portfolio <ExternalLink size={12} />
                  </a>
                )}
                {profile.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    LinkedIn <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}

            {profile.preferredRoles && profile.preferredRoles.length > 0 && (
              <div>
                <h3 style={{ fontSize: '0.875rem', marginBottom: '8px' }}>Preferred Collaboration Roles</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {profile.preferredRoles.map((r) => (
                    <span key={r} className="badge badge-success">{r}</span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 style={{ fontSize: '0.875rem', marginBottom: '8px' }}>
                Self-Declared Skills
              </h3>
              {profile.skills.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {profile.skills.map((s) => (
                    <span key={s} className="skill-chip">{s}</span>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>No skills listed yet.</span>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ marginTop: '24px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="field">
                <label className="label" htmlFor="prof-name">Name</label>
                <input id="prof-name" type="text" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="prof-exp">Experience Level</label>
                <select id="prof-exp" className="select" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="prof-bio">Short Introduction</label>
              <textarea id="prof-bio" className="textarea" maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="field">
                <label className="label" htmlFor="prof-avail">Availability</label>
                <input id="prof-avail" type="text" className="input" value={availability} onChange={(e) => setAvailability(e.target.value)} placeholder="e.g. 8 hrs/week" />
              </div>
              <div className="field">
                <label className="label" htmlFor="prof-avatar">Avatar Image URL</label>
                <input id="prof-avatar" type="url" className="input" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
              <div className="field">
                <label className="label" htmlFor="prof-gh">GitHub URL</label>
                <input id="prof-gh" type="url" className="input" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="prof-port">Portfolio URL</label>
                <input id="prof-port" type="url" className="input" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="prof-li">LinkedIn URL</label>
                <input id="prof-li" type="url" className="input" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
              </div>
            </div>

            <TagInput id="prof-roles" label="Preferred Collaboration Roles" tags={preferredRoles} onChange={setPreferredRoles} maxTags={10} placeholder="e.g. Frontend Developer, UI Designer" />
            <TagInput id="prof-skills" label="Skills" tags={skills} onChange={setSkills} maxTags={20} />
            <TagInput id="prof-interests" label="Interests" tags={interests} onChange={setInterests} maxTags={20} />

            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Demonstrated Contributions */}
      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>
          Project Participation & Contributions ({contributions.length})
        </h2>
        {contributions.length === 0 ? (
          <div className="card">
            <p style={{ marginBottom: 0 }}>No project contributions recorded yet.</p>
          </div>
        ) : (
          <div className="grid-2">
            {contributions.map((c, idx) => (
              <Link key={idx} to={`/projects/${c.project._id}`} className="card card-interactive">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span className="badge badge-success">{c.projectRole}</span>
                  <span className="badge badge-sage">{c.project.status}</span>
                </div>
                <h3 style={{ fontSize: '1.0625rem', marginBottom: '4px' }}>{c.project.title}</h3>
                {c.contributionSummary && (
                  <p style={{ fontSize: '0.84rem', marginBottom: 0 }}>{c.contributionSummary}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Reviews & Reputation */}
      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>
          Reviews &amp; Reputation ({reviewStats?.reviewCount ?? 0})
        </h2>
        {!reviewStats || reviewStats.reviewCount === 0 ? (
          <div className="card">
            <p style={{ marginBottom: 0 }}>
              No reviews yet. Reviews appear here after collaborating on completed GrowMate projects.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="card-tinted" style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-deep-forest)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Star size={20} fill="currentColor" />
                  {reviewStats.averageRating} / 5
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                  Based on {reviewStats.reviewCount} verified project review{reviewStats.reviewCount === 1 ? '' : 's'}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.8125rem' }}>
                <span>Communication: <strong>{reviewStats.breakdown.communication}</strong></span>
                <span>Reliability: <strong>{reviewStats.breakdown.reliability}</strong></span>
                <span>Contribution: <strong>{reviewStats.breakdown.contribution}</strong></span>
                <span>Collaboration: <strong>{reviewStats.breakdown.collaboration}</strong></span>
              </div>
            </div>

            {reviews.map((rev) => {
              const projTitle = typeof rev.projectId === 'object' ? rev.projectId.title : 'Completed Project';
              const projId = typeof rev.projectId === 'object' ? rev.projectId._id : rev.projectId;
              return (
                <div key={rev._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Link to={`/users/${rev.reviewerId._id}`} style={{ fontWeight: 600 }}>
                        {rev.reviewerId.name}
                      </Link>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                        on <Link to={`/projects/${projId}`}>{projTitle}</Link>
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Star size={12} fill="currentColor" />
                        {rev.overallRating}/5
                      </span>
                      {currentUser && currentUser.id !== rev.reviewerId._id && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={reportingId === rev._id}
                          onClick={async () => {
                            setReportingId(rev._id);
                            try {
                              await reviewsApi.report(rev._id);
                              setMessage('Review reported for moderation.');
                            } catch (err) {
                              setError(err instanceof ApiError ? err.message : 'Could not report review.');
                            } finally {
                              setReportingId(null);
                            }
                          }}
                          title="Report inappropriate review"
                        >
                          <Flag size={13} />
                          Report
                        </button>
                      )}
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>{rev.comment}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Projects Created */}
      <section>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>
          Projects Published ({createdProjects.length})
        </h2>
        {createdProjects.length > 0 ? (
          <div className="grid-projects">
            {createdProjects.map((p) => (
              <ProjectCard key={p._id} project={p} />
            ))}
          </div>
        ) : (
          <div className="card">
            <p style={{ marginBottom: isOwnProfile ? '12px' : 0 }}>No projects published yet.</p>
            {isOwnProfile && (
              <Link to="/projects/new" className="btn btn-primary btn-sm">Start a Project</Link>
            )}
          </div>
        )}
      </section>
      <InviteToProjectModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        collaborator={{
          _id: profile.id || profile._id || targetId || '',
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          bio: profile.bio,
          experienceLevel: profile.experienceLevel,
          skills: profile.skills,
          preferredRoles: profile.preferredRoles,
          availability: profile.availability,
        }}
        onSuccess={(projectTitle) => setMessage(`Invitation sent to ${profile.name} for "${projectTitle}".`)}
      />
    </div>
  );
}
