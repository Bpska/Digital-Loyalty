import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { ShieldCheck, Mail, LockKeyhole, Eye, EyeOff, KeyRound, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../store/authStore';
import { api, apiError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('LOGIN'); // LOGIN | FORGOT_EMAIL | FORGOT_OTP
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');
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
  async function requestResetOtp(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      await api.post('/auth/forgot-password', { email: resetEmail.trim().toLowerCase() }, { skipAuth: true });
      setNotice('If an active account matches that email, an OTP has been sent. Enter the OTP and your new password.');
      setMode('FORGOT_OTP');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  async function confirmResetPassword(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      await api.post('/auth/reset-password', { otp: otp.trim(), newPassword }, { skipAuth: true });
      setNotice('Password reset successfully. Sign in with your new password.');
      setEmail(resetEmail.trim().toLowerCase());
      setPassword('');
      setOtp('');
      setNewPassword('');
      setMode('LOGIN');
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
        {mode === 'LOGIN' ? (
          <form onSubmit={submit} className="login-form">
            <span className="login-shield">
              <ShieldCheck size={26} />
            </span>
            <span className="eyebrow">WELCOME BACK</span>
            <h2>Sign in to your workspace</h2>
            <p>Use your HeyLane internal staff or super administrator account.</p>
            {notice && (
              <div
                style={{
                  borderRadius: '10px',
                  border: '1px solid #a7f3d0',
                  backgroundColor: '#ecfdf5',
                  color: '#065f46',
                  padding: '10px 12px',
                  fontSize: '12px',
                  marginBottom: '12px',
                }}
              >
                {notice}
              </div>
            )}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="admin-password" style={{ marginBottom: 0 }}>Password</label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setError('');
                  setNotice('');
                  setMode('FORGOT_EMAIL');
                }}
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: 0,
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#007f5f',
                }}
              >
                Forgot password?
              </button>
            </div>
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
        ) : mode === 'FORGOT_EMAIL' ? (
          <form onSubmit={requestResetOtp} className="login-form">
            <span className="login-shield">
              <KeyRound size={24} />
            </span>
            <span className="eyebrow">ACCOUNT RECOVERY</span>
            <h2>Forgot your password?</h2>
            <p>Enter your Master Panel work email to receive a reset OTP.</p>
            <label htmlFor="reset-email">Work email address</label>
            <div className="login-input">
              <Mail size={18} />
              <input
                id="reset-email"
                type="email"
                required
                placeholder="you@heylane.in"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
            </div>
            {error && (
              <div className="master-error" role="alert">
                {error}
              </div>
            )}
            <Button type="submit" isLoading={loading} className="w-full justify-center py-3 mt-3">
              Send Reset OTP
            </Button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode('LOGIN');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                marginTop: '14px',
                background: 'transparent',
                border: 0,
                color: '#5a7263',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={14} /> Back to Sign in
            </button>
          </form>
        ) : (
          <form onSubmit={confirmResetPassword} className="login-form">
            <span className="login-shield">
              <KeyRound size={24} />
            </span>
            <span className="eyebrow">RESET PASSWORD</span>
            <h2>Enter OTP &amp; new password</h2>
            <p>Confirm the 6-digit OTP and set a strong new password.</p>
            {notice && (
              <div
                style={{
                  borderRadius: '10px',
                  border: '1px solid #a7f3d0',
                  backgroundColor: '#ecfdf5',
                  color: '#065f46',
                  padding: '10px 12px',
                  fontSize: '12px',
                  marginBottom: '12px',
                }}
              >
                {notice}
              </div>
            )}
            <label htmlFor="reset-otp">6-digit OTP</label>
            <div className="login-input">
              <KeyRound size={18} />
              <input
                id="reset-otp"
                type="text"
                required
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </div>
            <label htmlFor="reset-new-password">New password</label>
            <div className="login-input">
              <LockKeyhole size={18} />
              <input
                id="reset-new-password"
                type={visible ? 'text' : 'password'}
                required
                minLength={10}
                placeholder="At least 10 chars (letter + number)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
            <Button type="submit" isLoading={loading} className="w-full justify-center py-3 mt-3">
              Reset Password
            </Button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode('LOGIN');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                marginTop: '14px',
                background: 'transparent',
                border: 0,
                color: '#5a7263',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={14} /> Back to Sign in
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
