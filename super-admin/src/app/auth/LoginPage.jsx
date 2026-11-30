import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { ShieldCheck, Mail, LockKeyhole, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../store/authStore';
import { apiError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="master-login">
      <section className="login-brand-panel">
        <a className="brand-link" href="/login">
          <span className="brand-mark">
            <img src="/heylane-mark.svg" alt="" />
          </span>
          <span className="brand-word">
            <strong>
              HeyLane<span className="brand-period">.</span>
            </strong>
            <small>MASTER PANEL</small>
          </span>
        </a>
        <div className="login-brand-copy">
          <span className="eyebrow">THE NEIGHBORHOOD, CONNECTED</span>
          <h1>
            One home for
            <br />
            everything HeyLane.
          </h1>
          <p>
            A considered space to manage your platform, support your businesses,
            and connect your team.
          </p>
          <div className="login-brand-line" />
        </div>
        <div className="login-footer">
          Built for the people behind the neighborhood.
        </div>
      </section>
      <section className="login-form-panel">
        <form onSubmit={submit} className="login-form">
          <span className="login-shield">
            <ShieldCheck size={26} />
          </span>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your workspace</h2>
          <p>Use your HeyLane super administrator account.</p>
          <label htmlFor="admin-email">Email address</label>
          <div className="login-input">
            <Mail size={18} />
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <label htmlFor="admin-password">Password</label>
          <div className="login-input">
            <LockKeyhole size={18} />
            <input
              id="admin-password"
              name="password"
              type={visible ? 'text' : 'password'}
              autoComplete="current-password"
              required
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && (
            <div className="master-error" role="alert">
              {error}
            </div>
          )}
          <Button
            type="submit"
            isLoading={loading}
            className="w-full justify-center py-3 mt-3"
          >
            Sign in
          </Button>
          <div className="login-security">
            <ShieldCheck size={16} />
            <span>Permissions are checked on every backend request.</span>
          </div>
        </form>
      </section>
    </main>
  );
}
