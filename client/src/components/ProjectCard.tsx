import { Link } from 'react-router-dom';
import { Bookmark, Clock, Users } from 'lucide-react';
import type { Project, UserSummary } from '../types';
import { StatusBadge } from './StatusBadge';

interface ProjectCardProps {
  project: Project;
  isSaved?: boolean;
  onToggleSave?: (projectId: string) => void;
}

export function ProjectCard({ project, isSaved, onToggleSave }: ProjectCardProps) {
  const organizer =
    typeof project.organizerId === 'object' && project.organizerId !== null
      ? (project.organizerId as UserSummary)
      : null;

  const visibleSkills = project.requiredSkills.slice(0, 3);
  const extraCount = Math.max(0, project.requiredSkills.length - 3);
  const rolesSummary =
    project.requiredRoles && project.requiredRoles.length > 0
      ? project.requiredRoles.map((r) => r.title).slice(0, 2).join(', ')
      : null;

  return (
    <div
      className="card card-interactive"
      style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <span className="badge badge-sage">{project.category.replace(/_/g, ' ')}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <StatusBadge status={project.status} />
          {onToggleSave && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '0 6px', height: '28px' }}
              aria-label={isSaved ? 'Remove bookmark' : 'Save project'}
              onClick={() => onToggleSave(project._id)}
            >
              <Bookmark
                size={15}
                fill={isSaved ? 'var(--color-forest-sage)' : 'none'}
                style={{
                  color: isSaved ? 'var(--color-forest-sage)' : 'var(--color-text-muted)',
                }}
              />
            </button>
          )}
        </div>
      </div>

      <Link to={`/projects/${project._id}`} style={{ display: 'block' }}>
        <h3 style={{ fontSize: '1.125rem', lineHeight: 1.35, marginBottom: '6px' }}>
          {project.title}
        </h3>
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
          {project.description}
        </p>
      </Link>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto' }}>
        {visibleSkills.map((skill) => (
          <span key={skill} className="skill-chip">
            {skill}
          </span>
        ))}
        {extraCount > 0 && <span className="skill-chip">+{extraCount}</span>}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
        {project.collaborationType && <StatusBadge status={project.collaborationType} />}
        {rolesSummary && (
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
            Roles: {rolesSummary}
          </span>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '12px',
          borderTop: '1px solid var(--color-border)',
          fontSize: '0.8125rem',
          color: 'var(--color-text-secondary)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <Users size={14} aria-hidden="true" />
          {project.activeMemberCount}/{project.teamSize}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <Clock size={14} aria-hidden="true" />
          {project.weeklyCommitment || project.expectedDuration}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--color-text-muted)',
        }}
      >
        <span>{organizer ? `By ${organizer.name}` : ''}</span>
        <span>{new Date(project.createdAt).toLocaleDateString()}</span>
      </div>
    </div>
  );
}
