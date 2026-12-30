import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, Clock, ExternalLink, Flag, FolderGit2, Star, Users } from 'lucide-react';
import { ApiError, applicationsApi, projectsApi, reportsApi, reviewsApi, usersApi } from '../services/api';
import type { Application, Project, ReviewItem, TeamMember, UserSummary } from '../types';
import { useAuth } from '../hooks/useAuth';
import { StatusBadge } from '../components/StatusBadge';
import { Modal } from '../components/Modal';
import { TagInput } from '../components/TagInput';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [skillCoverage, setSkillCoverage] = useState<{
    coveredSkills: string[];
    neededSkills: string[];
    openSpots: number;
  } | null>(null);
  const [myApplicationStatus, setMyApplicationStatus] = useState<string | null>(null);
  const [myMembershipRole, setMyMembershipRole] = useState<string | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Structured Role-Based Application Modal
  const [applyOpen, setApplyOpen] = useState(false);
  const [roleApplied, setRoleApplied] = useState('Contributor');
  const [relevantSkills, setRelevantSkills] = useState<string[]>([]);
  const [introduction, setIntroduction] = useState('');
  const [whyJoin, setWhyJoin] = useState('');
  const [experience, setExperience] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [availability, setAvailability] = useState('');
  const [contributionNote, setContributionNote] = useState('');
  const [applying, setApplying] = useState(false);

  // Report Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<'spam' | 'misleading' | 'inappropriate' | 'harassment' | 'other'>('misleading');
  const [reportDetails, setReportDetails] = useState('');

  // Completed Project Reviews
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [revieweeId, setRevieweeId] = useState('');
  const [overallRating, setOverallRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [reliabilityRating, setReliabilityRating] = useState(5);
  const [contributionRating, setContributionRating] = useState(5);
  const [collaborationRating, setCollaborationRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await projectsApi.getById(id);
      setProject(res.data.project);
      setTeamMembers(res.data.teamMembers);
      setSkillCoverage(res.data.skillCoverage);
      setMyApplicationStatus(res.data.myApplicationStatus);
      setMyMembershipRole(res.data.myMembershipRole);

      if (res.data.project.requiredRoles?.length) {
        setRoleApplied(res.data.project.requiredRoles[0]!.title);
      }

      if (res.data.myMembershipRole === 'organizer') {
        const appRes = await applicationsApi.listForProject(id);
        setApplications(appRes.data.applications);
      }

      if (res.data.project.status === 'completed') {
        const revRes = await reviewsApi.getForProject(id);
        setReviews(revRes.data.reviews);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load project');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setApplying(true);
    setError('');
    try {
      await applicationsApi.apply(id, {
        roleApplied,
        relevantSkills,
        introduction,
        whyJoin,
        experience,
        portfolioUrl: portfolioUrl || undefined,
        availability,
        contributionNote,
      });
      setApplyOpen(false);
      setContributionNote('');
      setMyApplicationStatus('pending');
      setSuccessMsg('Application submitted! The project owner will review it.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  const handleReview = async (appId: string, decision: 'accepted' | 'rejected') => {
    setError('');
    try {
      await applicationsApi.review(appId, decision);
      setSuccessMsg(`Application ${decision}.`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not review application');
    }
  };

  const handleToggleBookmark = async () => {
    if (!user || !project) return;
    const isSaved = user.savedProjectIds?.includes(project._id);
    const res = isSaved
      ? await usersApi.unsaveProject(project._id)
      : await usersApi.saveProject(project._id);
    setUser(res.data.user);
  };

  const handleReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!project) return;
    await reportsApi.create({
      targetType: 'project',
      targetId: project._id,
      reason: reportReason,
      details: reportDetails,
    });
    setReportOpen(false);
    setReportDetails('');
    setSuccessMsg('Report submitted. Thank you for helping keep GrowMate safe.');
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this project permanently?')) return;
    try {
      await projectsApi.remove(id);
      navigate('/my-projects');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete project');
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: '380px' }} />;
  }

  if (!project) {
    return <div className="alert alert-error">{error || 'Project not found'}</div>;
  }

  const organizer =
    typeof project.organizerId === 'object' ? (project.organizerId as UserSummary) : null;
  const isOrganizer = myMembershipRole === 'organizer';
  const isMember = Boolean(myMembershipRole);
  const isSaved = Boolean(user?.savedProjectIds?.includes(project._id));
  const canApply =
    Boolean(user) &&
    !isMember &&
    !myApplicationStatus &&
    project.status === 'open' &&
    (project.recruitmentStatus ?? 'open') === 'open' &&
    project.activeMemberCount < project.teamSize;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: '24px',
        }}
        className="detail-grid"
      >
        <style>{`
          @media (min-width: 900px) {
            .detail-grid { grid-template-columns: 2fr 1fr !important; align-items: start; }
          }
        `}</style>

        {/* Main Content */}
        <div className="card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-sage">{project.category.replace(/_/g, ' ')}</span>
              <StatusBadge status={project.status} />
              {project.collaborationType && <StatusBadge status={project.collaborationType} />}
              {project.recruitmentStatus && project.recruitmentStatus !== 'open' && (
                <StatusBadge status={project.recruitmentStatus} />
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {user && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleToggleBookmark}>
                  <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              )}
              {isOrganizer && (
                <>
                  <Link to={`/projects/${project._id}/edit`} className="btn btn-secondary btn-sm">
                    Edit
                  </Link>
                  <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>

          <div>
            <h1 style={{ fontSize: '1.875rem', marginBottom: '12px' }}>{project.title}</h1>
            <p style={{ whiteSpace: 'pre-line', marginBottom: 0 }}>{project.description}</p>
          </div>

          {project.problemStatement && (
            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Problem Statement</h3>
              <p style={{ marginBottom: 0, fontSize: '0.9375rem' }}>{project.problemStatement}</p>
            </div>
          )}

          {/* WHAT YOU'LL GAIN */}
          <div className="card-tinted" style={{ borderLeft: '4px solid var(--color-forest-sage)' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '6px' }}>What you&apos;ll gain</h3>
            <p style={{ fontSize: '0.9rem', marginBottom: '8px' }}>
              {project.whatYouGain ||
                'Gain hands-on experience shipping real features with a collaborative team, build portfolio-worthy work, and receive credit for your contributions.'}
            </p>
            {project.termsDetails && (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <strong>Terms & Recognition:</strong> {project.termsDetails}
              </div>
            )}
          </div>

          {/* Required Roles */}
          {project.requiredRoles && project.requiredRoles.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Roles Needed</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {project.requiredRoles.map((r, i) => (
                  <span key={i} className="badge badge-sage">
                    {r.title} (×{r.count})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Required Skills & Coverage */}
          <div>
            <h3 style={{ fontSize: '0.95rem', marginBottom: '8px' }}>Required Skills & Team Coverage</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              {project.requiredSkills.map((s) => {
                const isCovered = skillCoverage?.coveredSkills.includes(s);
                return (
                  <span key={s} className={isCovered ? 'badge badge-success' : 'skill-chip'}>
                    {s} {isCovered ? '✓ Covered' : '(Needed)'}
                  </span>
                );
              })}
            </div>
            {project.preferredExperienceLevel && project.preferredExperienceLevel !== 'any' && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Preferred experience: <strong>{project.preferredExperienceLevel}</strong>
              </span>
            )}
          </div>

          {(project.githubUrl || project.demoUrl) && (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  <FolderGit2 size={14} /> GitHub <ExternalLink size={12} />
                </a>
              )}
              {project.demoUrl && (
                <a href={project.demoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  Demo / Reference <ExternalLink size={12} />
                </a>
              )}
            </div>
          )}

          {project.status === 'completed' && (project.outcomeSummary || project.outcomeUrl) && (
            <div className="card" style={{ backgroundColor: 'var(--status-success-bg)' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--status-success)', marginBottom: '6px' }}>
                Completed Outcome
              </h3>
              {project.outcomeSummary && (
                <p style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>
                  {project.outcomeSummary}
                </p>
              )}
              {project.outcomeUrl && (
                <a
                  href={project.outcomeUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                >
                  View Project Outcome <ExternalLink size={14} />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
              <Users size={16} />
              <span>
                <strong>{project.activeMemberCount}</strong> of <strong>{project.teamSize}</strong>{' '}
                team spots filled
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
              <Clock size={16} />
              <span>
                {project.weeklyCommitment ? `${project.weeklyCommitment} · ` : ''}
                {project.expectedDuration}
              </span>
            </div>

            {isMember ? (
              <Link to={`/projects/${project._id}/workspace`} className="btn btn-primary">
                Open Team Workspace
              </Link>
            ) : !user ? (
              <Link to="/login" className="btn btn-primary">
                Log in to Apply
              </Link>
            ) : myApplicationStatus ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.875rem' }}>Your application:</span>
                <StatusBadge status={myApplicationStatus} />
              </div>
            ) : canApply ? (
              <button type="button" className="btn btn-primary" onClick={() => setApplyOpen(true)}>
                Apply to Join
              </button>
            ) : (
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Recruitment is currently {project.recruitmentStatus || 'closed'}.
              </span>
            )}

            {user && !isOrganizer && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => setReportOpen(true)}
              >
                <Flag size={13} /> Report project
              </button>
            )}
          </div>

          {organizer && (
            <div className="card">
              <h3 style={{ fontSize: '0.9375rem', marginBottom: '8px' }}>Project Owner</h3>
              <Link
                to={`/users/${organizer._id}`}
                style={{ fontWeight: 600, display: 'block', marginBottom: '4px' }}
              >
                {organizer.name}
              </Link>
              {organizer.bio && (
                <p style={{ fontSize: '0.8125rem', marginBottom: 0 }}>{organizer.bio}</p>
              )}
            </div>
          )}

          <div className="card">
            <h3 style={{ fontSize: '0.9375rem', marginBottom: '10px' }}>
              Team ({teamMembers.length})
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {teamMembers.map((m) => (
                <li
                  key={m._id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem' }}
                >
                  <Link to={`/users/${m.userId._id}`} style={{ fontWeight: 500 }}>
                    {m.userId.name}
                  </Link>
                  <span className="badge badge-sage">{m.projectRole || m.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Organizer Applications Queue */}
      {isOrganizer && (
        <section className="card-elevated">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>
            Applications ({applications.length})
          </h2>
          {applications.length === 0 ? (
            <p style={{ marginBottom: 0 }}>No applications received yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {applications.map((app) => {
                const applicant =
                  typeof app.applicantId === 'object' ? (app.applicantId as UserSummary) : null;
                return (
                  <div
                    key={app._id}
                    className="card"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '16px',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        {applicant ? (
                          <Link to={`/users/${applicant._id}`} style={{ fontWeight: 600 }}>
                            {applicant.name}
                          </Link>
                        ) : (
                          <strong>Applicant</strong>
                        )}
                        {app.roleApplied && <span className="badge badge-sage">{app.roleApplied}</span>}
                        <StatusBadge status={app.status} />
                      </div>
                      <p style={{ fontSize: '0.875rem', marginBottom: '6px' }}>{app.contributionNote}</p>
                      {app.availability && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                          Availability: {app.availability}
                        </div>
                      )}
                      {app.portfolioUrl && (
                        <a href={app.portfolioUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                          Portfolio / GitHub →
                        </a>
                      )}
                    </div>

                    {app.status === 'pending' && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleReview(app._id, 'accepted')}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleReview(app._id, 'rejected')}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Completed Project Team Reviews */}
      {project.status === 'completed' && (
        <section className="card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>
            Collaborator Reviews ({reviews.length})
          </h2>

          {user && myMembershipRole && (() => {
            const reviewedIds = new Set(
              reviews
                .filter((r) => r.reviewerId._id === user.id)
                .map((r) => r.revieweeId._id)
            );
            const eligibleTeammates = teamMembers.filter(
              (m) => m.userId._id !== user.id && !reviewedIds.has(m.userId._id)
            );
            if (eligibleTeammates.length === 0) return null;
            const selectedTarget = revieweeId || eligibleTeammates[0]!.userId._id;

            const handleReviewSubmit = async (e: FormEvent) => {
              e.preventDefault();
              setSubmittingReview(true);
              setError('');
              setSuccessMsg('');
              try {
                await reviewsApi.create({
                  projectId: project._id,
                  revieweeId: selectedTarget,
                  overallRating,
                  communicationRating,
                  reliabilityRating,
                  contributionRating,
                  collaborationRating,
                  comment: reviewComment.trim(),
                });
                setReviewComment('');
                setRevieweeId('');
                setSuccessMsg('Thank you! Your collaborator review has been published.');
                await loadDetail();
              } catch (err) {
                setError(err instanceof ApiError ? err.message : 'Failed to submit review.');
              } finally {
                setSubmittingReview(false);
              }
            };

            return (
              <form
                onSubmit={handleReviewSubmit}
                className="card-tinted"
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                <h3 style={{ fontSize: '1rem', margin: 0 }}>Review a Collaborator</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label className="label" htmlFor="rev-member">Teammate</label>
                    <select
                      id="rev-member"
                      className="select"
                      value={selectedTarget}
                      onChange={(e) => setRevieweeId(e.target.value)}
                    >
                      {eligibleTeammates.map((m) => (
                        <option key={m.userId._id} value={m.userId._id}>
                          {m.userId.name} ({m.projectRole || m.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  {[
                    { id: 'rev-overall', label: 'Overall', val: overallRating, set: setOverallRating },
                    { id: 'rev-comm', label: 'Communication', val: communicationRating, set: setCommunicationRating },
                    { id: 'rev-rel', label: 'Reliability', val: reliabilityRating, set: setReliabilityRating },
                    { id: 'rev-contrib', label: 'Contribution', val: contributionRating, set: setContributionRating },
                    { id: 'rev-collab', label: 'Collaboration', val: collaborationRating, set: setCollaborationRating },
                  ].map((item) => (
                    <div key={item.id} className="field" style={{ marginBottom: 0 }}>
                      <label className="label" htmlFor={item.id}>{item.label}</label>
                      <select
                        id={item.id}
                        className="select"
                        value={item.val}
                        onChange={(e) => item.set(Number(e.target.value))}
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label className="label" htmlFor="rev-comment">Written Review</label>
                  <textarea
                    id="rev-comment"
                    className="textarea"
                    required
                    minLength={10}
                    maxLength={1200}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share specific feedback on their communication, reliability, and contribution..."
                  />
                </div>
                <div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submittingReview}>
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            );
          })()}

          {reviews.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              No collaborator reviews submitted for this project yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {reviews.map((rev) => (
                <div key={rev._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ fontSize: '0.875rem' }}>
                      <Link to={`/users/${rev.reviewerId._id}`} style={{ fontWeight: 600 }}>
                        {rev.reviewerId.name}
                      </Link>{' '}
                      reviewed{' '}
                      <Link to={`/users/${rev.revieweeId._id}`} style={{ fontWeight: 600 }}>
                        {rev.revieweeId.name}
                      </Link>
                    </div>
                    <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Star size={12} fill="currentColor" />
                      {rev.overallRating}/5
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem' }}>{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Structured Role Application Modal */}
      <Modal isOpen={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply to ${project.title}`}>
        <form onSubmit={handleApply} style={{ maxHeight: '75vh', overflowY: 'auto', paddingRight: '4px' }}>
          <div className="field">
            <label className="label" htmlFor="app-role">Role You Are Applying For</label>
            {project.requiredRoles && project.requiredRoles.length > 0 ? (
              <select
                id="app-role"
                className="select"
                value={roleApplied}
                onChange={(e) => setRoleApplied(e.target.value)}
              >
                {project.requiredRoles.map((r, i) => (
                  <option key={i} value={r.title}>{r.title}</option>
                ))}
                <option value="Contributor">General Contributor</option>
              </select>
            ) : (
              <input
                id="app-role"
                type="text"
                className="input"
                value={roleApplied}
                onChange={(e) => setRoleApplied(e.target.value)}
                placeholder="e.g. Frontend Developer, UI Designer"
              />
            )}
          </div>

          <TagInput
            id="app-skills"
            label="Your Relevant Skills"
            tags={relevantSkills}
            onChange={setRelevantSkills}
            placeholder="e.g. React, TypeScript"
          />

          <div className="field">
            <label className="label" htmlFor="app-intro">Short Introduction (optional)</label>
            <input
              id="app-intro"
              type="text"
              className="input"
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              placeholder="Who are you and what do you work on?"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="app-why">Why Do You Want to Join? (optional)</label>
            <input
              id="app-why"
              type="text"
              className="input"
              value={whyJoin}
              onChange={(e) => setWhyJoin(e.target.value)}
              placeholder="What excites you about this project?"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="app-exp">Relevant Experience (optional)</label>
            <input
              id="app-exp"
              type="text"
              className="input"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Past projects, coursework, or tools used"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="field">
              <label className="label" htmlFor="app-port">Portfolio / GitHub URL</label>
              <input
                id="app-port"
                type="url"
                className="input"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="app-avail">Availability</label>
              <input
                id="app-avail"
                type="text"
                className="input"
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                placeholder="e.g. 6 hrs/week"
              />
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="apply-note">Expected Contribution</label>
            <textarea
              id="apply-note"
              className="textarea"
              required
              minLength={15}
              value={contributionNote}
              onChange={(e) => setContributionNote(e.target.value)}
              placeholder="Explain what you can build or contribute to this project..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setApplyOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={applying}>
              {applying ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal isOpen={reportOpen} onClose={() => setReportOpen(false)} title="Report Project">
        <form onSubmit={handleReport}>
          <div className="field">
            <label className="label" htmlFor="rep-reason">Reason</label>
            <select
              id="rep-reason"
              className="select"
              value={reportReason}
              onChange={(e) =>
                setReportReason(
                  e.target.value as 'spam' | 'misleading' | 'inappropriate' | 'harassment' | 'other'
                )
              }
            >
              <option value="misleading">Misleading terms or description</option>
              <option value="spam">Spam or unsolicited promotion</option>
              <option value="inappropriate">Inappropriate content</option>
              <option value="harassment">Harassment</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="rep-details">Details (optional)</label>
            <textarea
              id="rep-details"
              className="textarea"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-danger">Submit Report</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
