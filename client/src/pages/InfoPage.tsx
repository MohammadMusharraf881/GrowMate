import { Link } from 'react-router-dom';

interface InfoPageProps {
  type: 'about' | 'contact' | 'privacy' | 'terms';
}

const CONTENT = {
  about: {
    badge: 'About GrowMate',
    title: 'Find collaborators. Turn ideas into real projects.',
    body: [
      'GrowMate is a collaborative project-building platform where students, developers, designers, creators, and entrepreneurs team up to build real work.',
      'Instead of acting as a job board or freelancing marketplace, GrowMate connects people around clear project roles, transparent collaboration terms, structured Team Workspaces, and a Completed Showcase highlighting individual contributions.',
      'People continue working in their preferred specialist software—like VS Code, GitHub, Figma, Premiere Pro, or DaVinci Resolve—while using GrowMate as the shared coordination layer.',
    ],
  },
  contact: {
    badge: 'Contact',
    title: 'Get in touch with GrowMate',
    body: [
      'Have feedback, feature ideas, or questions about collaborating on GrowMate?',
      'Reach out through our community channels or open an issue in the project repository.',
    ],
  },
  privacy: {
    badge: 'Legal',
    title: 'Privacy Policy',
    body: [
      'GrowMate collects only the account and profile information you choose to provide (name, email, bio, skills, links, and project participation).',
      'Authentication uses HTTP-only cookies and hashed passwords. Private project workspaces are accessible only to active team members.',
    ],
  },
  terms: {
    badge: 'Legal',
    title: 'Terms of Use',
    body: [
      'GrowMate is a collaborative project-building platform. Project owners must describe collaboration terms, time commitment, and recognition honestly.',
      'Joining a project on GrowMate does not automatically grant salary, employment, or equity unless explicitly agreed upon by the team outside the platform.',
    ],
  },
};

export function InfoPage({ type }: InfoPageProps) {
  const item = CONTENT[type];
  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <div className="card-elevated">
        <span className="badge badge-sage" style={{ marginBottom: '12px' }}>
          {item.badge}
        </span>
        <h1 style={{ fontSize: '1.875rem', marginBottom: '16px' }}>{item.title}</h1>
        {item.body.map((p, idx) => (
          <p key={idx} style={{ fontSize: '1rem' }}>
            {p}
          </p>
        ))}
        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <Link to="/explore" className="btn btn-primary btn-sm">
            Explore Projects
          </Link>
          <Link to="/collaborators" className="btn btn-secondary btn-sm">
            Find Collaborators
          </Link>
        </div>
      </div>
    </div>
  );
}
