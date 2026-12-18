import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Server, ShieldAlert, UserPlus } from 'lucide-react';
import {
  AppUser,
  getApiBaseUrl,
  loginWithEmail,
  registerUserAccount,
  RemoteAppConfig,
  setApiBaseUrl,
} from '../engine/apiClient';

interface Props {
  appConfig: RemoteAppConfig | null;
  initialNotice?: string | null;
  onAuthenticated: (token: string, user: AppUser, config: RemoteAppConfig) => void;
}

export const LoginScreen: React.FC<Props> = ({ appConfig, initialNotice, onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [apiUrl, setApiUrl] = useState(() => getApiBaseUrl());
  const [showServerBox, setShowServerBox] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialNotice ?? null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (appConfig?.maintenanceMode) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center', padding: 28 }}>
          <ShieldAlert size={40} color="#7e2d40" style={{ marginBottom: 10 }} />
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Maintenance Mode</div>
          <p style={{ fontSize: 13.5, color: '#5d5155', lineHeight: 1.5, margin: 0 }}>
            {appConfig.maintenanceMessage}
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setApiBaseUrl(apiUrl);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await loginWithEmail(email, password);
        onAuthenticated(res.token, res.user, res.appConfig);
      } else {
        const res = await registerUserAccount({ name, email, phone, password });
        if (res.pending || !res.token) {
          setInfoMsg(res.message || 'Account created! Waiting for admin approval.');
          setMode('login');
        } else {
          onAuthenticated(res.token, res.user, res.appConfig);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to server. Check Server URL below.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 68,
                height: 40,
                borderRadius: 10,
                background: '#040a14',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 3,
                overflow: 'hidden',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                flexShrink: 0,
              }}
            >
              <img
                src="./brand-logo.jpg"
                alt="Samachar Banao"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 18 }}>Samachar Banao</div>
              <div style={{ fontSize: 12, color: '#6e6367' }}>Sign in to News Studio</div>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            title="Admin Server URL"
            onClick={() => setShowServerBox((v) => !v)}
          >
            <Server size={18} color="#7e2d40" />
          </button>
        </div>

        {showServerBox && (
          <div
            style={{
              background: '#f8ecef',
              border: '1px solid #e2cdd4',
              borderRadius: 10,
              padding: 10,
              marginBottom: 12,
            }}
          >
            <div className="ui-field" style={{ marginBottom: 4 }}>
              <label>Connected Admin Backend URL</label>
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://192.168.1.103:4000"
              />
            </div>
            <div style={{ fontSize: 11, color: '#6e6367' }}>
              Set this to your Admin Server URL (e.g. local LAN IP or Render/VPS URL).
            </div>
          </div>
        )}

        <div className="subtab-row" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`subtab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`subtab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="ui-field">
                <label>Full Name / Channel Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="ui-field">
                <label>Mobile Number (Optional)</label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="ui-field">
            <label>Email</label>
            <input
              type="email"
              required
              placeholder="reporter@newsbanno.pro"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="ui-field">
            <label>Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: 40 }}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                style={{ position: 'absolute', right: 4, width: 32, height: 32 }}
              >
                {showPassword ? <EyeOff size={16} color="#6e6367" /> : <Eye size={16} color="#6e6367" />}
              </button>
            </div>
          </div>

          {error && (
            <div style={{ color: '#b91c1c', fontSize: 12.5, fontWeight: 700, marginBottom: 10 }}>
              {error}
            </div>
          )}
          {infoMsg && (
            <div style={{ color: '#166534', fontSize: 12.5, fontWeight: 700, marginBottom: 10 }}>
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn primary"
            style={{ width: '100%', minHeight: 44 }}
          >
            {mode === 'login' ? <Lock size={15} /> : <UserPlus size={15} />}
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login to Studio'
                : 'Register Account'}
          </button>
        </form>

        <div
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid #ebe1e5',
            fontSize: 11.5,
            color: '#6e6367',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>Demo User: reporter@newsbanno.pro / Demo@12345</span>
          <button
            type="button"
            className="ui-pill"
            onClick={() => {
              setMode('login');
              setEmail('reporter@newsbanno.pro');
              setPassword('Demo@12345');
            }}
          >
            Fill Demo
          </button>
        </div>
      </div>
    </div>
  );
};
