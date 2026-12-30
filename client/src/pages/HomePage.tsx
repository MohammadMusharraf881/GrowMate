import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  Compass,
  FolderGit2,
  Layers,
  Sprout,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { projectsApi } from '../services/api';
import type { Project } from '../types';
import { ProjectCard } from '../components/ProjectCard';
import { FadeInSection, FloatingPreview, StaggerGrid, StaggerItem } from '../components/MotionPrimitives';

export function HomePage() {
  const { user, authStatus, showDemoContent } = useAuth();
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeatured = useCallback(() => {
    setLoading(true);
    setError('');
    projectsApi
      .list({ status: 'open', limit: 6 })
      .then((res) => setFeaturedProjects(res.data))
      .catch(() => setError('Could not load featured projects.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  return (
    <div style={{ overflowX: 'hidden' }}>
      {/* HERO */}
      <section
        style={{
          backgroundColor: 'var(--color-warm-ivory)',
          borderBottom: '1px solid var(--color-border)',
          padding: '64px 0 72px',
        }}
      >
        <div className="container">
          <div
            className="hero-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: '40px',
              alignItems: 'center',
            }}
          >
            <style>{`
              @media (min-width: 960px) {
                .hero-grid { grid-template-columns: 1.1fr 0.9fr !important; }
              }
            `}</style>

            <div>
              <span className="badge badge-sage" style={{ marginBottom: '16px' }}>
                <Sprout size={12} style={{ marginRight: '5px' }} />
                Collaborative Project-Building Platform
              </span>
              <h1
                style={{
                  fontSize: 'clamp(2.2rem, 4.4vw, 3.25rem)',
                  lineHeight: 1.12,
                  fontWeight: 700,
                  marginBottom: '18px',
                }}
              >
                Great ideas need great people.
              </h1>
              <p style={{ fontSize: '1.08rem', lineHeight: 1.65, maxWidth: '580px', marginBottom: '28px' }}>
                Find collaborators with the skills you need, join projects that help you grow, and
                turn ideas into something real.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <Link to="/explore" className="btn btn-primary btn-lg">
                  Explore Projects <ArrowRight size={17} />
                </Link>
                <Link to={user ? '/projects/new' : '/register'} className="btn btn-outline btn-lg">
                  Start a Project
                </Link>
              </div>
            </div>

            {/* Auth-Aware Hero Slot: Loading -> Skeleton | Unauthenticated -> Labeled Demo | Authenticated -> Real Hub */}
            {authStatus === 'loading' ? (
              <div className="skeleton" style={{ height: '280px' }} />
            ) : showDemoContent ? (
              <FloatingPreview offset={5}>
                <div className="card-elevated" style={{ borderTop: '4px solid var(--color-forest-sage)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <span className="badge badge-sage">Open Source · Web App</span>
                    <span className="badge badge-warm">Illustrative Demo · Example</span>
                  </div>
                  <h3 style={{ fontSize: '1.1875rem', marginBottom: '6px' }}>
                    Accessible Campus Transit Tracker
                  </h3>
                  <p style={{ fontSize: '0.875rem', marginBottom: '14px' }}>
                    See how a React developer, UI designer, and QA tester form a team around clear
                    roles and milestones.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                    <div className="card-tinted" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem' }}>
                      <span><strong>React & JS</strong> · Project Owner</span>
                      <span className="badge badge-success">Filled</span>
                    </div>
                    <div className="card-tinted" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem' }}>
                      <span><strong>Backend Developer</strong> (Node.js)</span>
                      <span className="badge badge-sage">Open Role</span>
                    </div>
                    <div className="card-tinted" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem' }}>
                      <span><strong>UI/UX Designer</strong> (Figma)</span>
                      <span className="badge badge-sage">Open Role</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-secondary)', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
                    <span>Example workflow preview</span>
                    <span>6 hrs/week · 4 weeks</span>
                  </div>
                </div>
              </FloatingPreview>
            ) : (
              <div className="card-elevated" style={{ borderTop: '4px solid var(--color-forest-sage)' }}>
                <span className="badge badge-success" style={{ marginBottom: '12px' }}>
                  Signed in as {user?.name}
                </span>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
                  Your collaboration workspace is ready
                </h3>
                <p style={{ fontSize: '0.9rem', marginBottom: '18px' }}>
                  Jump straight into your active projects, review applications, or discover real
                  projects looking for your skills.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  <Link to="/dashboard" className="btn btn-primary btn-sm">
                    Go to Dashboard
                  </Link>
                  <Link to="/my-projects" className="btn btn-secondary btn-sm">
                    My Projects
                  </Link>
                  <Link to="/collaborators" className="btn btn-outline btn-sm">
                    Find Collaborators
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* WHY GROWMATE? */}
      <section style={{ padding: '72px 0' }}>
        <div className="container">
          <FadeInSection>
            <div style={{ maxWidth: '640px', marginBottom: '36px' }}>
              <span className="badge badge-sage" style={{ marginBottom: '8px' }}>Why GrowMate?</span>
              <h2 style={{ fontSize: '1.875rem', marginBottom: '8px' }}>
                Stop building alone or getting stuck in endless tutorials
              </h2>
              <p style={{ marginBottom: 0 }}>
                GrowMate bridges the gap between having an idea and shipping real work with a team.
              </p>
            </div>
          </FadeInSection>

          <StaggerGrid className="grid-2">
            {[
              {
                title: 'Have an idea but need teammates?',
                desc: 'Publish your project, list the exact roles and skills you need, and review structured applications from interested contributors.',
              },
              {
                title: 'Want real project experience beyond tutorials?',
                desc: 'Join active teams building web apps, AI tools, research, or creative media—and earn real portfolio credit for your contributions.',
              },
            ].map((item) => (
              <StaggerItem key={item.title}>
                <div className="card-elevated" style={{ height: '100%' }}>
                  <h3 style={{ fontSize: '1.15rem', marginBottom: '8px' }}>{item.title}</h3>
                  <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>{item.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* VALUE FOR CONTRIBUTORS */}
      <section
        style={{
          backgroundColor: 'var(--color-warm-ivory)',
          borderTop: '1px solid var(--color-border)',
          borderBottom: '1px solid var(--color-border)',
          padding: '68px 0',
        }}
      >
        <div className="container">
          <FadeInSection>
            <div style={{ maxWidth: '640px', marginBottom: '32px' }}>
              <span className="badge badge-warm" style={{ marginBottom: '8px' }}>Value for Contributors</span>
              <h2 style={{ fontSize: '1.875rem', marginBottom: '8px' }}>What you gain by building together</h2>
              <p style={{ marginBottom: 0 }}>
                Every project clearly lists collaboration terms, expected commitment, and how
                contributors are credited—without false promises of guaranteed jobs or equity.
              </p>
            </div>
          </FadeInSection>

          <StaggerGrid className="grid-projects">
            {[
              { icon: Code2, title: 'Practical experience', desc: 'Work on real codebases, designs, and deliverables with deadlines.' },
              { icon: Briefcase, title: 'Portfolio projects', desc: 'Showcase your specific contributions on completed project pages.' },
              { icon: Users, title: 'Collaboration skills', desc: 'Practice dividing tasks, hitting milestones, and working across roles.' },
              { icon: Compass, title: 'Networking', desc: 'Meet motivated peers, builders, and creators outside your immediate circle.' },
              { icon: Layers, title: 'Learning by building', desc: 'Apply frameworks and tools in a real team environment.' },
              { icon: Award, title: 'Recognition', desc: 'Receive explicit attribution for the role and work you contributed.' },
            ].map((g) => (
              <StaggerItem key={g.title}>
                <div className="card" style={{ height: '100%' }}>
                  <g.icon size={20} style={{ color: 'var(--color-forest-sage)', marginBottom: '10px' }} />
                  <h3 style={{ fontSize: '1.0625rem', marginBottom: '6px' }}>{g.title}</h3>
                  <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>{g.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* FEATURED REAL PROJECTS FROM DATABASE */}
      <section style={{ padding: '72px 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '1.875rem', marginBottom: '4px' }}>Featured open projects</h2>
              <p style={{ marginBottom: 0 }}>Real projects currently looking for collaborators.</p>
            </div>
            <Link to="/explore" className="btn btn-secondary btn-sm">
              View All Projects <ArrowRight size={14} />
            </Link>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}{' '}
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadFeatured}>
                Try Again
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid-projects">
              <div className="skeleton" style={{ height: '220px' }} />
              <div className="skeleton" style={{ height: '220px' }} />
              <div className="skeleton" style={{ height: '220px' }} />
            </div>
          ) : featuredProjects.length === 0 ? (
            <div className="card-elevated" style={{ textAlign: 'center', padding: '40px 24px' }}>
              <FolderGit2 size={28} style={{ color: 'var(--color-forest-sage)', marginBottom: '10px' }} />
              <h3>No open projects published yet</h3>
              <p style={{ marginBottom: '16px' }}>
                Be the first to publish a project and invite collaborators to your team.
              </p>
              <Link to={user ? '/projects/new' : '/register'} className="btn btn-primary btn-sm">
                Start a Project
              </Link>
            </div>
          ) : (
            <div className="grid-projects">
              {featuredProjects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* READY TO BUILD SOMETHING? */}
      <section
        style={{
          backgroundColor: 'var(--color-pale-sage)',
          borderTop: '1px solid var(--color-light-sage)',
          padding: '72px 0',
          textAlign: 'center',
        }}
      >
        <div className="container" style={{ maxWidth: '660px' }}>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.35rem)', marginBottom: '12px' }}>
            Ready to build something real?
          </h2>
          <p style={{ fontSize: '1.05rem', marginBottom: '28px' }}>
            Publish an idea, join a team that matches your skills, and ship work you are proud to
            showcase.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Link to={user ? '/projects/new' : '/register'} className="btn btn-primary btn-lg">
              {user ? 'Start a Project' : 'Create Free Account'} <ArrowRight size={17} />
            </Link>
            <Link to="/explore" className="btn btn-outline btn-lg">
              Explore Projects
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
