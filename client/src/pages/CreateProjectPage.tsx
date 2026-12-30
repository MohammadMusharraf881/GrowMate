import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { ApiError, projectsApi } from '../services/api';
import type {
  CollaborationType,
  PreferredExperienceLevel,
  ProjectCategory,
  ProjectStage,
  RequiredRole,
} from '../types';
import { TagInput } from '../components/TagInput';

export function CreateProjectPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('web_development');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [requiredRoles, setRequiredRoles] = useState<RequiredRole[]>([]);
  const [roleTitleDraft, setRoleTitleDraft] = useState('');
  const [roleCountDraft, setRoleCountDraft] = useState(1);

  const [preferredExperienceLevel, setPreferredExperienceLevel] =
    useState<PreferredExperienceLevel>('any');
  const [weeklyCommitment, setWeeklyCommitment] = useState('5–8 hrs/week');
  const [preferredAvailability, setPreferredAvailability] = useState('Evenings / Weekends');
  const [expectedDuration, setExpectedDuration] = useState('4 weeks');
  const [teamSize, setTeamSize] = useState(4);

  const [collaborationType, setCollaborationType] = useState<CollaborationType>('voluntary');
  const [termsDetails, setTermsDetails] = useState('');
  const [whatYouGain, setWhatYouGain] = useState('');

  const [stage, setStage] = useState<ProjectStage>('idea');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const addRole = () => {
    if (!roleTitleDraft.trim()) return;
    setRequiredRoles((prev) => [...prev, { title: roleTitleDraft.trim(), count: roleCountDraft }]);
    setRoleTitleDraft('');
    setRoleCountDraft(1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (requiredSkills.length === 0) {
      setError('Please add at least 1 required skill.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await projectsApi.create({
        title,
        description,
        problemStatement: problemStatement || undefined,
        category,
        requiredSkills,
        requiredRoles,
        preferredExperienceLevel,
        weeklyCommitment: weeklyCommitment || undefined,
        preferredAvailability: preferredAvailability || undefined,
        expectedDuration,
        teamSize,
        collaborationType,
        termsDetails: termsDetails || undefined,
        whatYouGain: whatYouGain || undefined,
        stage,
        githubUrl: githubUrl || undefined,
        demoUrl: demoUrl || undefined,
        coverImageUrl: coverImageUrl || undefined,
      });
      navigate(`/projects/${res.data.project._id}`);
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) {
        setError(err.details.map((d) => d.message).join('. '));
      } else {
        setError(err instanceof ApiError ? err.message : 'Failed to create project');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      <div className="card-elevated">
        <h1 style={{ fontSize: '1.75rem', marginBottom: '6px' }}>Publish a Project</h1>
        <p style={{ marginBottom: '24px' }}>
          Share your idea, define the roles and skills you need, and make collaboration terms
          explicit.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <h2 style={{ fontSize: '1.125rem', marginBottom: '12px' }}>1. Basic Information</h2>
          <div className="field">
            <label className="label" htmlFor="proj-title">Project Title</label>
            <input
              id="proj-title"
              type="text"
              className="input"
              required
              minLength={5}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Accessible Campus Transit Tracker"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="proj-desc">Description</label>
            <textarea
              id="proj-desc"
              className="textarea"
              required
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you are building, what exists so far, and how the team will work together..."
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="proj-prob">Problem Being Solved (optional)</label>
            <textarea
              id="proj-prob"
              className="textarea"
              style={{ minHeight: '80px' }}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="Why does this project matter?"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
            <div className="field">
              <label className="label" htmlFor="proj-cat">Category</label>
              <select
                id="proj-cat"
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
              <label className="label" htmlFor="proj-stage">Current Stage</label>
              <select
                id="proj-stage"
                className="select"
                value={stage}
                onChange={(e) => setStage(e.target.value as ProjectStage)}
              >
                <option value="idea">Idea</option>
                <option value="planning">Planning</option>
                <option value="building">Building</option>
                <option value="testing">Testing</option>
                <option value="launched">Launched</option>
              </select>
            </div>
          </div>

          <h2 style={{ fontSize: '1.125rem', margin: '20px 0 12px' }}>2. Collaboration Requirements</h2>
          <TagInput
            id="proj-skills"
            label="Required Skills & Technologies"
            tags={requiredSkills}
            onChange={setRequiredSkills}
            placeholder="e.g. React, Node.js, Figma, Testing"
          />

          <div className="field">
            <label className="label" htmlFor="role-title">Required Roles (optional)</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="role-title"
                type="text"
                className="input"
                value={roleTitleDraft}
                onChange={(e) => setRoleTitleDraft(e.target.value)}
                placeholder="e.g. Backend Developer, UI Designer"
              />
              <input
                type="number"
                className="input"
                style={{ width: '80px' }}
                min={1}
                max={10}
                value={roleCountDraft}
                onChange={(e) => setRoleCountDraft(Number(e.target.value))}
                aria-label="Role count"
              />
              <button type="button" className="btn btn-secondary" onClick={addRole}>
                <Plus size={15} /> Add
              </button>
            </div>
            {requiredRoles.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                {requiredRoles.map((r, idx) => (
                  <span key={`${r.title}-${idx}`} className="skill-chip">
                    {r.title} (×{r.count})
                    <button
                      type="button"
                      onClick={() => setRequiredRoles((prev) => prev.filter((_, i) => i !== idx))}
                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '16px' }}>
            <div className="field">
              <label className="label" htmlFor="proj-size">Total Team Size (2–20)</label>
              <input
                id="proj-size"
                type="number"
                className="input"
                min={2}
                max={20}
                required
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label className="label" htmlFor="proj-exp">Experience Level</label>
              <select
                id="proj-exp"
                className="select"
                value={preferredExperienceLevel}
                onChange={(e) => setPreferredExperienceLevel(e.target.value as PreferredExperienceLevel)}
              >
                <option value="any">Any Level</option>
                <option value="beginner">Beginner Friendly</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="proj-week">Weekly Commitment</label>
              <input
                id="proj-week"
                type="text"
                className="input"
                value={weeklyCommitment}
                onChange={(e) => setWeeklyCommitment(e.target.value)}
                placeholder="e.g. 5–8 hrs/week"
              />
            </div>

            <div className="field">
              <label className="label" htmlFor="proj-duration">Expected Duration</label>
              <input
                id="proj-duration"
                type="text"
                className="input"
                required
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(e.target.value)}
                placeholder="e.g. 4 weeks"
              />
            </div>
          </div>

          <div className="field">
            <label className="label" htmlFor="proj-avail">Preferred Availability (optional)</label>
            <input
              id="proj-avail"
              type="text"
              className="input"
              value={preferredAvailability}
              onChange={(e) => setPreferredAvailability(e.target.value)}
              placeholder="e.g. Async + weekend syncs"
            />
          </div>

          <h2 style={{ fontSize: '1.125rem', margin: '20px 0 12px' }}>3. Project Terms & What Contributors Gain</h2>
          <div className="field">
            <label className="label" htmlFor="proj-collab">Collaboration Arrangement</label>
            <select
              id="proj-collab"
              className="select"
              value={collaborationType}
              onChange={(e) => setCollaborationType(e.target.value as CollaborationType)}
            >
              <option value="voluntary">Voluntary / Unpaid Collaboration</option>
              <option value="open_source">Open-Source Contribution</option>
              <option value="startup_exploration">Shared Startup / Product Exploration</option>
              <option value="paid">Paid Collaboration</option>
              <option value="other">Other Mutually Agreed Arrangement</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="proj-gain">What You&apos;ll Gain (for contributors)</label>
            <textarea
              id="proj-gain"
              className="textarea"
              style={{ minHeight: '85px' }}
              value={whatYouGain}
              onChange={(e) => setWhatYouGain(e.target.value)}
              placeholder="Explain what contributors will build, learn, and how they will be credited in the showcase..."
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="proj-terms">Terms, Recognition & Ownership Notes (optional)</label>
            <textarea
              id="proj-terms"
              className="textarea"
              style={{ minHeight: '80px' }}
              value={termsDetails}
              onChange={(e) => setTermsDetails(e.target.value)}
              placeholder="Clarify portfolio credit, licensing, or any compensation/ownership expectations honestly..."
            />
          </div>

          <h2 style={{ fontSize: '1.125rem', margin: '20px 0 12px' }}>4. External Links (optional)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div className="field">
              <label className="label" htmlFor="proj-gh">GitHub Repository URL</label>
              <input
                id="proj-gh"
                type="url"
                className="input"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="proj-demo">Demo / Reference URL</label>
              <input
                id="proj-demo"
                type="url"
                className="input"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="proj-cover">Cover Image URL</label>
              <input
                id="proj-cover"
                type="url"
                className="input"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Publish Project'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
