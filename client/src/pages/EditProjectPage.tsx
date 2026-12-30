import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, projectsApi } from '../services/api';
import type {
  CollaborationType,
  ProjectCategory,
  ProjectStatus,
  RecruitmentStatus,
} from '../types';
import { TagInput } from '../components/TagInput';

export function EditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('web_development');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [expectedDuration, setExpectedDuration] = useState('');
  const [weeklyCommitment, setWeeklyCommitment] = useState('');
  const [teamSize, setTeamSize] = useState(4);
  const [status, setStatus] = useState<ProjectStatus>('open');
  const [recruitmentStatus, setRecruitmentStatus] = useState<RecruitmentStatus>('open');
  const [collaborationType, setCollaborationType] = useState<CollaborationType>('voluntary');
  const [whatYouGain, setWhatYouGain] = useState('');
  const [outcomeSummary, setOutcomeSummary] = useState('');
  const [outcomeUrl, setOutcomeUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    projectsApi
      .getById(id)
      .then((res) => {
        const p = res.data.project;
        setTitle(p.title);
        setDescription(p.description);
        setCategory(p.category);
        setRequiredSkills(p.requiredSkills);
        setExpectedDuration(p.expectedDuration);
        setWeeklyCommitment(p.weeklyCommitment || '');
        setTeamSize(p.teamSize);
        setStatus(p.status);
        setRecruitmentStatus(p.recruitmentStatus || 'open');
        setCollaborationType(p.collaborationType || 'voluntary');
        setWhatYouGain(p.whatYouGain || '');
        setOutcomeSummary(p.outcomeSummary || '');
        setOutcomeUrl(p.outcomeUrl || '');
        setGithubUrl(p.githubUrl || '');
        setDemoUrl(p.demoUrl || '');
      })
      .catch(() => setError('Could not load project'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setError('');
    setSubmitting(true);
    try {
      await projectsApi.update(id, {
        title,
        description,
        category,
        requiredSkills,
        expectedDuration,
        weeklyCommitment: weeklyCommitment || undefined,
        teamSize,
        status,
        recruitmentStatus,
        collaborationType,
        whatYouGain: whatYouGain || undefined,
        githubUrl: githubUrl || undefined,
        demoUrl: demoUrl || undefined,
        outcomeSummary: outcomeSummary || undefined,
        outcomeUrl: outcomeUrl || undefined,
      });
      navigate(`/projects/${id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update project');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: '320px', maxWidth: '680px', margin: '0 auto' }} />;
  }

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <div className="card-elevated">
        <h1 style={{ fontSize: '1.75rem', marginBottom: '20px' }}>Edit Project</h1>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="label" htmlFor="edit-title">Title</label>
            <input
              id="edit-title"
              type="text"
              className="input"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="edit-desc">Description</label>
            <textarea
              id="edit-desc"
              className="textarea"
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px' }}>
            <div className="field">
              <label className="label" htmlFor="edit-cat">Category</label>
              <select
                id="edit-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
              >
                <option value="web_development">Web Development</option>
                <option value="mobile_applications">Mobile Applications</option>
                <option value="ai_ml">AI & Machine Learning</option>
                <option value="data_science">Data Science</option>
                <option value="open_source">Open Source</option>
                <option value="startup_ideas">Startup & Product Ideas</option>
                <option value="research">Research</option>
                <option value="creative_projects">Creative Projects</option>
                <option value="content_media">Content & Media</option>
                <option value="social_impact">Social Impact</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="edit-status">Project Status</label>
              <select
                id="edit-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="edit-rec">Recruitment</label>
              <select
                id="edit-rec"
                className="select"
                value={recruitmentStatus}
                onChange={(e) => setRecruitmentStatus(e.target.value as RecruitmentStatus)}
              >
                <option value="open">Open</option>
                <option value="paused">Paused</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="edit-size">Team Size</label>
              <input
                id="edit-size"
                type="number"
                className="input"
                min={2}
                max={20}
                required
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
            <div className="field">
              <label className="label" htmlFor="edit-collab">Collaboration Type</label>
              <select
                id="edit-collab"
                className="select"
                value={collaborationType}
                onChange={(e) => setCollaborationType(e.target.value as CollaborationType)}
              >
                <option value="voluntary">Voluntary / Unpaid</option>
                <option value="open_source">Open Source</option>
                <option value="startup_exploration">Startup Exploration</option>
                <option value="paid">Paid</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="edit-duration">Duration</label>
              <input
                id="edit-duration"
                type="text"
                className="input"
                required
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="edit-week">Weekly Commitment</label>
              <input
                id="edit-week"
                type="text"
                className="input"
                value={weeklyCommitment}
                onChange={(e) => setWeeklyCommitment(e.target.value)}
              />
            </div>
          </div>

          <TagInput
            id="edit-skills"
            label="Required Skills"
            tags={requiredSkills}
            onChange={setRequiredSkills}
          />

          <div className="field">
            <label className="label" htmlFor="edit-gain">What You&apos;ll Gain</label>
            <textarea
              id="edit-gain"
              className="textarea"
              style={{ minHeight: '80px' }}
              value={whatYouGain}
              onChange={(e) => setWhatYouGain(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="field">
              <label className="label" htmlFor="edit-gh">GitHub URL</label>
              <input
                id="edit-gh"
                type="url"
                className="input"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="edit-demo">Demo URL</label>
              <input
                id="edit-demo"
                type="url"
                className="input"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
              />
            </div>
          </div>

          {status === 'completed' && (
            <>
              <div className="field">
                <label className="label" htmlFor="edit-outcome">Outcome Summary (for Showcase)</label>
                <textarea
                  id="edit-outcome"
                  className="textarea"
                  value={outcomeSummary}
                  onChange={(e) => setOutcomeSummary(e.target.value)}
                  placeholder="What did the team build and accomplish?"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="edit-outcome-url">Outcome Link</label>
                <input
                  id="edit-outcome-url"
                  type="url"
                  className="input"
                  value={outcomeUrl}
                  onChange={(e) => setOutcomeUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => navigate(`/projects/${id}`)}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
