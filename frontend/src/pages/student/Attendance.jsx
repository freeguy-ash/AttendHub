import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Loader2, Search } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import StatusBadge from '../../components/StatusBadge';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { fmtDate, fmtTime } from '../../utils/formatTime';

export default function StudentAttendance() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/student/attendance');
  const [roll, setRoll] = useState(user.roll_number || '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  async function handleMark(e) {
    e.preventDefault();
    setBusy(true);
    setSuccess(null);
    try {
      const { data: res } = await api.post('/attendance/mark', {
        roll_number: roll.trim(),
        session_code: code.trim().toUpperCase(),
      });
      setSuccess(res);
      setCode('');
      toast.success('Attendance marked!');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const records = data?.records || [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (q && !r.subject.toLowerCase().includes(q) && !(r.subject_code || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, filter, query]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="card">
        <h1 className="font-display text-xl font-bold">Mark attendance</h1>
        <p className="mb-4 text-sm text-black/55">
          Connect to the CR&apos;s hotspot if asked, then enter the code shown on the CR&apos;s screen.
        </p>
        <form onSubmit={handleMark} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="roll">Roll number</label>
              <input id="roll" className="input font-mono" value={roll} onChange={(e) => setRoll(e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="code">Session code</label>
              <input
                id="code"
                className="input text-center font-mono text-xl uppercase tracking-[0.35em]"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="K7P2QX"
                autoComplete="off"
                required
              />
            </div>
          </div>
          <button className="btn-primary w-full" disabled={busy || code.trim().length < 4}>
            {busy && <Loader2 className="animate-spin" size={16} />} Mark me present
          </button>
        </form>

        {success && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">Attendance recorded</p>
              <p className="text-sm">{success.subject} · {fmtTime(success.marked_time)}</p>
            </div>
          </div>
        )}
      </section>

      <section className="card space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-lg font-semibold">History</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-black/[0.04] p-1">
              {['all', 'present', 'absent', 'pending'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                    filter === tab ? 'bg-white text-ink shadow-sm' : 'text-black/55 hover:text-ink'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
              <input
                className="input !py-1.5 !pl-8 !text-xs sm:w-44"
                placeholder="Filter subject..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No matching records" text={records.length === 0 ? 'Your records will appear here.' : 'Try changing the status filter or search query.'} />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/[0.06]">
            <table className="w-full">
              <thead className="bg-paper/70">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Subject</th>
                  <th className="th">Marked at</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {filtered.map((r, i) => (
                  <tr key={i} className="hover:bg-paper/50">
                    <td className="td font-mono text-xs tabular-nums">{fmtDate(r.date)}</td>
                    <td className="td font-medium">
                      {r.subject}
                      {r.subject_code && <span className="ml-2 font-mono text-xs text-black/45">{r.subject_code}</span>}
                    </td>
                    <td className="td font-mono text-xs tabular-nums">{fmtTime(r.marked_time)}</td>
                    <td className="td"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
