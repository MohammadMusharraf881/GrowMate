import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function SettingsPage() {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div className="card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Account Settings</h1>
          <p style={{ marginBottom: 0 }}>Manage your GrowMate account and collaboration profile.</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Name:</strong> {user?.name}
          </div>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Email:</strong> {user?.email}
          </div>
          <div style={{ fontSize: '0.875rem' }}>
            <strong>Experience Level:</strong> {user?.experienceLevel}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/profile" className="btn btn-primary btn-sm">
            Edit Profile & Links
          </Link>
          <Link to="/dashboard" className="btn btn-secondary btn-sm">
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
