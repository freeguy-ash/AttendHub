import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertTriangle, ArrowRight, CalendarCheck, CalendarX, Loader2, Percent, QrCode, Trophy } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import Countdown from '../../components/Countdown';
import Modal from '../../components/Modal';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { fmtTime } from '../../utils/formatTime';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/student/dashboard', { interval: 30000 });
  const [markOpen, setMarkOpen] = useState(false);
  const [roll, setRoll] = useState(user.roll_number || '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleQuickMark(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data: res } = await api.post('/attendance/mark', {
        roll_number: roll.trim(),
        session_code: code.trim().toUpperCase(),
      });
      toast.success(`Marked present for ${res.subject}`);
      setCode('');
      setMarkOpen(false);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { attendance, subject_breakdown = [], average_score, graded_tests_count = 0, today, active_tests } = data;
  const low = attendance.percentage < 75;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Hi, {user.full_name.split(' ')[0]}</h1>
          <p className="mt-0.5 text-sm text-black/55">
            Roll No. <span className="font-mono font-semibold text-ink">{user.roll_number}</span> · Here is your academic overview.
          </p>
        </div>
        <button onClick={() => setMarkOpen(true)} className="btn-primary shrink-0">
          <QrCode size={16} /> Mark attendance
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Attendance"
          value={`${attendance.percentage}%`}
          hint={low ? 'Below 75% — attend more classes' : 'Above 75% requirement'}
          icon={Percent}
          tone={low ? 'rose' : 'brand'}
        />
        <StatCard
          label="Attended"
          value={`${attendance.attended}/${attendance.total}`}
          hint="Completed sessions"
          icon={CalendarCheck}
        />
        <StatCard label="Missed" value={attendance.missed} hint="Sessions missed" icon={CalendarX} tone="rose" />
        <StatCard
          label="Avg. score"
          value={average_score != null ? `${average_score}%` : '—'}
          hint={graded_tests_count ? `Across ${graded_tests_count} graded test${graded_tests_count > 1 ? 's' : ''}` : 'No released results yet'}
          icon={Trophy}
          tone="indigo"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="card">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Subject-wise attendance</h2>
                <p className="text-xs text-black/50">Minimum 75% required per subject</p>
              </div>
              <Link to="/student/attendance" className="text-xs font-semibold text-brand-600 hover:underline">
                Full history →
              </Link>
            </div>
            {subject_breakdown.length === 0 ? (
              <EmptyState title="No completed sessions yet" text="Subject progress bars appear after your first class session." />
            ) : (
              <div className="space-y-4">
                {subject_breakdown.map((s) => {
                  const isLow = s.percentage < 75;
                  return (
                    <div key={s.subject}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-ink">{s.subject}</span>
                          {s.code && <span className="font-mono text-xs text-black/45">{s.code}</span>}
                          {isLow && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                              <AlertTriangle size={11} /> Below 75%
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="text-xs text-black/50">
                            {s.attended}/{s.total}
                          </span>
                          <span className={`font-display font-bold ${isLow ? 'text-rose-600' : 'text-ink'}`}>
                            {s.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isLow ? 'bg-rose-600' : 'bg-brand-600'}`}
                          style={{ width: `${s.percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Today&apos;s classes</h2>
              <Link to="/student/attendance" className="text-xs font-semibold text-brand-600 hover:underline">
                Mark attendance →
              </Link>
            </div>
            {today.length === 0 ? (
              <EmptyState title="No classes today" text="Sessions appear here once your CR starts them." />
            ) : (
              <ul className="divide-y divide-black/[0.06]">
                {today.map((c, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-ink">{c.subject}</p>
                      <p className="font-mono text-xs text-black/45 tabular-nums">
                        {c.code ? `${c.code} · ` : ''}
                        {c.start_time ? fmtTime(c.start_time) : ''}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="card flex flex-col lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Active tests</h2>
              <p className="text-xs text-black/50">Complete before the window closes</p>
            </div>
            <Link to="/student/tests" className="text-xs font-semibold text-brand-600 hover:underline">
              All tests →
            </Link>
          </div>
          {active_tests.length === 0 ? (
            <EmptyState title="No active tests" text="Published tests show up here during their window." />
          ) : (
            <div className="space-y-3">
              {active_tests.map((t) => (
                <div key={t.id} className="rounded-xl border border-black/[0.07] bg-paper/60 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                        {t.subject_code ? `${t.subject_code} · ` : ''}
                        {t.subject}
                      </p>
                      <p className="mt-0.5 font-display text-base font-bold text-ink">{t.name}</p>
                      <p className="mt-0.5 text-xs text-black/55">
                        {t.question_count} Qs · {t.duration_minutes} min
                        {t.in_progress ? ` · ${t.answered_count}/${t.question_count} answered` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-lg border border-black/[0.08] bg-white px-2.5 py-1 text-right">
                      <span className="block text-[10px] font-semibold uppercase text-black/45">Closes in</span>
                      <Countdown deadline={t.expiry_time} serverTime={data.server_time} className="text-xs font-bold" />
                    </div>
                  </div>
                  <div className="flex justify-end border-t border-black/[0.06] pt-2.5">
                    <Link to={`/student/tests/${t.id}/take`} className="btn-primary !py-1.5 !text-xs">
                      {t.in_progress ? 'Resume test' : 'Start test'} <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal open={markOpen} title="Mark session attendance" onClose={() => setMarkOpen(false)}>
        <p className="mb-4 text-sm text-black/55">
          Enter the short session code displayed on your CR&apos;s screen.
        </p>
        <form onSubmit={handleQuickMark} className="space-y-4">
          <div>
            <label className="label" htmlFor="quick-roll">Roll number</label>
            <input id="quick-roll" className="input font-mono" value={roll} onChange={(e) => setRoll(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="quick-code">Session code</label>
            <input
              id="quick-code"
              className="input text-center font-mono text-2xl uppercase tracking-[0.35em]"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder="K7P2QX"
              autoComplete="off"
              autoFocus
              required
            />
          </div>
          <button className="btn-primary w-full" disabled={busy || code.trim().length < 4}>
            {busy && <Loader2 className="animate-spin" size={16} />} Mark me present
          </button>
        </form>
      </Modal>
    </div>
  );
}
