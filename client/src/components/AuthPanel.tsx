import React from 'react';
import type { AuthProvider, AuthUser } from '../hooks/useAuth';
import type { CloudSyncStatus } from '../hooks/useGame';

interface Props {
  loading: boolean;
  user: AuthUser | null;
  providers: AuthProvider[];
  authError: string | null;
  cloudStatus: CloudSyncStatus;
  cloudError: string | null;
  onLogin: (providerId: string) => void;
  onLogout: () => void;
}

function getCloudLabel(status: CloudSyncStatus) {
  switch (status) {
    case 'syncing':
      return '동기화 중';
    case 'saved':
      return '클라우드 저장';
    case 'error':
      return '동기화 오류';
    default:
      return '로컬 저장';
  }
}

const AuthPanel: React.FC<Props> = ({
  loading,
  user,
  providers,
  authError,
  cloudStatus,
  cloudError,
  onLogin,
  onLogout,
}) => {
  const message = cloudError || authError;

  if (loading) {
    return <div className="auth-panel auth-panel--loading">계정 확인 중...</div>;
  }

  if (user) {
    return (
      <div className="auth-panel">
        <div className="auth-panel__user">
          {user.avatarUrl ? (
            <img className="auth-panel__avatar" src={user.avatarUrl} alt={user.displayName} />
          ) : (
            <div className="auth-panel__avatar auth-panel__avatar--fallback">
              {user.displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="auth-panel__meta">
            <span className="auth-panel__name">{user.displayName}</span>
            <span className={`auth-panel__status auth-panel__status--${cloudStatus}`}>
              {getCloudLabel(cloudStatus)}
            </span>
          </div>
        </div>
        <button className="btn btn--secondary auth-panel__action" onClick={onLogout}>
          로그아웃
        </button>
        {message && <span className="auth-panel__message">{message}</span>}
      </div>
    );
  }

  if (!providers.length) {
    return (
      <div className="auth-panel">
        <span className="auth-panel__placeholder">소셜 로그인 미설정</span>
        {message && <span className="auth-panel__message">{message}</span>}
      </div>
    );
  }

  return (
    <div className="auth-panel">
      <span className="auth-panel__placeholder">클라우드 저장</span>
      <div className="auth-panel__providers">
        {providers.map((provider) => (
          <button
            key={provider.id}
            className="btn btn--secondary auth-panel__provider-btn"
            onClick={() => onLogin(provider.id)}
          >
            {provider.name}
          </button>
        ))}
      </div>
      {message && <span className="auth-panel__message">{message}</span>}
    </div>
  );
};

export default AuthPanel;
