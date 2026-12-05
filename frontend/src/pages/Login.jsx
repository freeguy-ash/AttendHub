import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, GraduationCap, Loader2, ShieldCheck, Timer, Zap } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { homeFor } from '../utils/roleRedirect';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const profile = await login(identifier, password);
      if (!profile) throw new Error('Logged in, but your profile was not found. Contact admin.');
      navigate(homeFor(profile.role), { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5 font-display text-xl font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <GraduationCap size={22} />
          </span>
          AttendHub
        </div>
        <div className="space-y-6">
          <h1 className="font-display text-4xl font-bold leading-tight">
            Attendance and tests,
            <br />
            without the paperwork.
          </h1>
          <p className="max-w-md text-white/75">
            Class representatives start live sessions with short-lived codes, while timed assessments stay synchronized
            to the server clock.
          </p>
          <div className="grid max-w-md gap-3 pt-2 text-sm text-white/80">
            <div className="flex items-center gap-3">
              <Zap size={16} className="shrink-0 text-brand-100" />
              <span>One-tap attendance check-in with live roster tracking</span>
            </div>
            <div className="flex items-center gap-3">
              <Timer size={16} className="shrink-0 text-brand-100" />
              <span>Server-authoritative test deadlines and auto-submit</span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck size={16} className="shrink-0 text-brand-100" />
              <span>Role-isolated dashboards for Students, CRs, and Faculty</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-white/45">Academic Attendance &amp; Assessment Platform</p>
      </div>

      <div className="flex flex-col items-center justify-center p-6">
        <div className="mb-6 flex items-center gap-2.5 font-display text-xl font-bold text-ink lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <GraduationCap size={19} />
          </span>
          AttendHub
        </div>

        <form onSubmit={handleSubmit} className="card w-full max-w-sm space-y-4 !p-7">
          <div>
            <h2 className="font-display text-2xl font-bold">Welcome back</h2>
            <p className="mt-1 text-sm text-black/55">Sign in with your college email or roll number.</p>
          </div>
          <div>
            <label className="label" htmlFor="identifier">Email or Roll Number</label>
            <input
              id="identifier"
              className="input"
              placeholder="e.g. 22CS001 or teacher@example.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                className="input pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-black/45 hover:bg-black/5 hover:text-ink"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button className="btn-primary w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" size={16} />} Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
