import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Check,
  ClipboardList,
  Copy,
  Download,
  Eye,
  Loader2,
  Play,
  Radio,
  Search,
  Square,
  Users,
  UserX,
} from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import Countdown from '../../components/Countdown';
import Modal from '../../components/Modal';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { fmtDate, fmtTime } from '../../utils/formatTime';
import { downloadCsv } from '../../utils/download';

const today = () => new Date().toISOString().slice(0, 10);

export default function CRDashboard() {
  const dash = useFetch('/cr/dashboard', { interval: 10000 });
  const options = useFetch('/cr/options'); // { subjects, sections }
  const history = useFetch('/sessions', { interval: 15000 });

  const [form, setForm] = useState({ subject_id: '', section_id: '', session_date: today(), minutes: 10 });
  const [busy, setBusy] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rosterTab, setRosterTab] = useState('present'); // 'present' | 'absent'
  const [rosterQuery, setRosterQuery] = useState('');
  const [viewSession, setViewSession] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Auto-select CR's own section when dashboard loads
  useEffect(() => {
    if (dash.data?.section_id && !form.section_id) {
      setForm((f) => ({ ...f, section_id: dash.data.section_id }));
    }
  }, [dash.data?.section_id, form.section_id]);

  const active = dash.data?.active_session;
  const live = useFetch(active ? `/sessions/${active.id}/attendance` : null, { interval: 5000, enabled: !!active });

  async function start(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/sessions', { ...form, minutes: Number(form.minutes) });
      toast.success('Attendance started');
      dash.reload();
      history.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    try {
      await api.post(`/sessions/${active.id}/stop`);
      toast.success('Session closed');
      setStopOpen(false);
      dash.reload();
      history.reload();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function copyCode() {
    if (!active?.session_code) return;
    try {
      await navigator.clipboard.writeText(active.session_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy code');
    }
  }

  async function openSessionModal(sessionId) {
    setViewLoading(true);
    try {
      const { data } = await api.get(`/sessions/${sessionId}/attendance`);
      setViewSession(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setViewLoading(false);
    }
  }

  const presentList = live.data?.present || [];
  const absentList = live.data?.absent || [];
  const totalCount = live.data?.total || 0;
  const livePct = totalCount > 0 ? Math.round((presentList.length / totalCount) * 100) : 0;

  const filteredRoster = useMemo(() => {
    const src = rosterTab === 'present' ? presentList : absentList;
    const q = rosterQuery.trim().toLowerCase();
    if (!q) return src;
    return src.filter(
      (s) => s.roll_number.toLowerCase().includes(q) || s.full_name.toLowerCase().includes(q)
    );
  }, [rosterTab, presentList, absentList, rosterQuery]);

  if (dash.loading || options.loading) return <Spinner />;
  if (dash.error) return <ErrorState message={dash.error} onRetry={dash.reload} />;

  const d = dash.data;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          {active && (
            <span className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" />
              Live session active
            </span>
          )}
          <h1 className="font-display text-2xl font-bold sm:text-3xl">CR Live Attendance Console</h1>
          <p className="mt-0.5 text-sm text-black/55">
            Start code-based check-ins, monitor live presence, and export session logs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Present today"
          value={d.today.present}
          hint={d.today.total ? `of ${d.today.total} students` : 'Latest session today'}
          icon={Users}
        />
        <StatCard label="Absent today" value={d.today.absent} hint="Not checked in" icon={UserX} tone="rose" />
        <StatCard label="Active tests" value={d.active_tests} hint="Currently open" icon={Radio} tone="amber" />
        <StatCard label="Pending submissions" value={d.pending_submissions} hint="In-progress attempts" icon={ClipboardList} tone="indigo" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Start / Active Session Card */}
        <section className="card lg:col-span-5">
          {active ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-brand-100 px-3 py-1 font-mono text-xs font-bold text-brand-700">
                  {active.subject} · {active.section}
                </span>
                <StatusBadge status="active" />
              </div>

              <div className="rounded-2xl border border-black/[0.07] bg-paper/70 p-6 text-center space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-black/45">Active Session Code</p>
                <p className="select-all font-mono text-5xl font-bold tracking-[0.22em] text-brand-700 sm:text-6xl">
                  {active.session_code}
                </p>
                <button type="button" onClick={copyCode} className="btn-ghost !rounded-full !py-1.5 !text-xs">
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  {copied ? 'Copied!' : 'Copy code'}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-paper/60 px-4 py-3 text-sm">
                <span className="font-medium text-black/60">Expires in</span>
                <Countdown deadline={active.expiry_time} serverTime={d.server_time} onExpire={dash.reload} className="text-base font-bold" />
              </div>

              <button type="button" className="btn-danger w-full" onClick={() => setStopOpen(true)}>
                <Square size={16} /> Stop attendance
              </button>
            </div>
          ) : (
            <form onSubmit={start} className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Start attendance</h2>
                <p className="text-xs text-black/50">Generate a short-lived code for your class.</p>
              </div>
              <div>
                <label className="label">Subject</label>
                <select className="input" value={form.subject_id} onChange={set('subject_id')} required>
                  <option value="">Select subject</option>
                  {options.data?.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code ? `${s.code} — ` : ''}{s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Class / section</label>
                <select className="input" value={form.section_id} onChange={set('section_id')} required>
                  <option value="">Select section</option>
                  {options.data?.sections.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Date</label>
                  <input type="date" className="input" value={form.session_date} onChange={set('session_date')} required />
                </div>
                <div>
                  <label className="label">Code valid (min)</label>
                  <input type="number" min="1" max="60" className="input" value={form.minutes} onChange={set('minutes')} required />
                </div>
              </div>
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" size={16} /> : <Play size={16} />} Start &amp; generate code
              </button>
            </form>
          )}
        </section>

        {/* Live Attendance Roster */}
        <section className="card space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Live attendance roster</h2>
              {active && (
                <p className="font-mono text-xs font-semibold text-brand-700 tabular-nums">
                  {presentList.length} of {totalCount} present · {livePct}%
                </p>
              )}
            </div>
            {active && (
              <button
                type="button"
                className="btn-ghost !py-1.5 !text-xs"
                onClick={() => downloadCsv(`/sessions/${active.id}/export`, 'attendance.csv').catch((e) => toast.error(e.message))}
              >
                <Download size={14} /> Export CSV
              </button>
            )}
          </div>

          {!active ? (
            <EmptyState title="No active session" text="Start attendance to see students join live." />
          ) : live.loading ? (
            <Spinner />
          ) : (
            <>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${livePct}%` }} />
              </div>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="inline-flex rounded-xl bg-black/[0.04] p-1 self-start">
                  <button
                    type="button"
                    onClick={() => setRosterTab('present')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      rosterTab === 'present' ? 'bg-white text-brand-700 shadow-sm' : 'text-black/55 hover:text-ink'
                    }`}
                  >
                    Present ({presentList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRosterTab('absent')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      rosterTab === 'absent' ? 'bg-white text-rose-700 shadow-sm' : 'text-black/55 hover:text-ink'
                    }`}
                  >
                    Absent ({absentList.length})
                  </button>
                </div>

                <div className="relative sm:w-56">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
                  <input
                    className="input !py-1.5 !pl-8 !text-xs"
                    placeholder="Search roll no. or name..."
                    value={rosterQuery}
                    onChange={(e) => setRosterQuery(e.target.value)}
                  />
                </div>
              </div>

              {filteredRoster.length === 0 ? (
                <EmptyState
                  title={rosterTab === 'present' && presentList.length === 0 ? 'Waiting for students…' : 'No matching students'}
                  text={rosterTab === 'present' && presentList.length === 0 ? 'Share the code with your class.' : 'Try another search query.'}
                />
              ) : (
                <div className="max-h-80 overflow-auto rounded-xl border border-black/[0.06]">
                  <table className="w-full">
                    <thead className="sticky top-0 bg-paper/95 backdrop-blur">
                      <tr>
                        <th className="th">Roll no.</th>
                        <th className="th">Name</th>
                        <th className="th text-right">{rosterTab === 'present' ? 'Marked at' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06]">
                      {filteredRoster.map((s) => (
                        <tr key={s.roll_number} className="hover:bg-paper/50">
                          <td className="td font-mono text-xs font-semibold tabular-nums">{s.roll_number}</td>
                          <td className="td font-medium">{s.full_name}</td>
                          <td className="td text-right font-mono text-xs tabular-nums">
                            {rosterTab === 'present' ? fmtTime(s.marked_time) : <StatusBadge status="absent" />}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Recent Sessions History */}
      <section className="card space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Recent sessions</h2>
          <p className="text-xs text-black/50">View rosters or download attendance CSVs for previous classes.</p>
        </div>

        {history.loading ? (
          <Spinner />
        ) : !history.data?.length ? (
          <EmptyState title="No sessions recorded yet" text="Completed and active sessions will appear here." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/[0.06]">
            <table className="w-full">
              <thead className="bg-paper/70">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Subject</th>
                  <th className="th">Code</th>
                  <th className="th">Attendance rate</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {history.data.map((s) => {
                  const rate = s.total_count > 0 ? Math.round((s.present_count / s.total_count) * 100) : 0;
                  return (
                    <tr key={s.id} className="hover:bg-paper/50">
                      <td className="td font-mono text-xs tabular-nums">{fmtDate(s.session_date)}</td>
                      <td className="td font-medium">
                        {s.subject}
                        <span className="ml-2 text-xs text-black/45">{s.section}</span>
                      </td>
                      <td className="td font-mono text-xs font-semibold">{s.session_code}</td>
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-black/[0.07]">
                            <div className={`h-full rounded-full ${rate < 75 ? 'bg-rose-500' : 'bg-brand-600'}`} style={{ width: `${rate}%` }} />
                          </div>
                          <span className="font-mono text-xs font-semibold tabular-nums">
                            {rate}% ({s.present_count}/{s.total_count})
                          </span>
                        </div>
                      </td>
                      <td className="td"><StatusBadge status={s.status === 'closed' ? 'completed' : s.status} /></td>
                      <td className="td text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            disabled={viewLoading}
                            onClick={() => openSessionModal(s.id)}
                            className="btn-ghost !px-2.5 !py-1.5 !text-xs"
                            aria-label="View roster"
                          >
                            <Eye size={14} /> View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadCsv(`/sessions/${s.id}/export`, `attendance-${s.subject}-${s.session_date}.csv`).catch((e) =>
                                toast.error(e.message)
                              )
                            }
                            className="btn-ghost !px-2.5 !py-1.5 !text-xs"
                          >
                            <Download size={14} /> CSV
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={stopOpen} title="Stop attendance?" onClose={() => setStopOpen(false)}>
        <p className="mb-4 text-sm text-black/60">Students will no longer be able to use this code.</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setStopOpen(false)}>Cancel</button>
          <button type="button" className="btn-danger" onClick={stop}>Stop session</button>
        </div>
      </Modal>

      <Modal
        open={!!viewSession}
        title={viewSession ? `${viewSession.session.subjects?.name || 'Session'} · ${fmtDate(viewSession.session.session_date)}` : 'Session Roster'}
        onClose={() => setViewSession(null)}
      >
        {viewSession && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-paper px-3.5 py-2.5 text-sm">
              <span>
                Present: <b className="font-mono text-brand-700">{viewSession.present.length}/{viewSession.total}</b>
              </span>
              <span className="font-mono text-xs text-black/50">Code: {viewSession.session.session_code}</span>
            </div>
            <div className="max-h-72 overflow-y-auto rounded-xl border border-black/[0.06]">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-paper">
                  <tr>
                    <th className="th">Roll no.</th>
                    <th className="th">Name</th>
                    <th className="th text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {viewSession.present.map((p) => (
                    <tr key={p.roll_number}>
                      <td className="td font-mono text-xs">{p.roll_number}</td>
                      <td className="td">{p.full_name}</td>
                      <td className="td text-right"><StatusBadge status="present" /></td>
                    </tr>
                  ))}
                  {viewSession.absent.map((a) => (
                    <tr key={a.roll_number}>
                      <td className="td font-mono text-xs">{a.roll_number}</td>
                      <td className="td">{a.full_name}</td>
                      <td className="td text-right"><StatusBadge status="absent" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
