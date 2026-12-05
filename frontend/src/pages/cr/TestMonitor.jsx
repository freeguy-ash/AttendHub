import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Clock, Download, Megaphone, Search, Users } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { fmtDuration, fmtTime } from '../../utils/formatTime';
import { downloadCsv } from '../../utils/download';

export default function TestMonitor({ base }) {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(`/tests/${id}/monitor`, { interval: 5000 });
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const canRelease = user.role === 'teacher' || user.role === 'admin';

  async function release() {
    try {
      await api.post(`/tests/${id}/release`);
      toast.success('Results released to students');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const rows = data?.rows || [];
  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q && !r.full_name.toLowerCase().includes(q) && !r.roll_number.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, query, statusFilter]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { test } = data;
  const scored = rows.filter((r) => r.marks_obtained != null).map((r) => r.marks_obtained);
  const inProgressCount = rows.filter((r) => r.status === 'in_progress').length;
  const submittedCount = rows.length - inProgressCount;
  const avgScore = scored.length > 0 ? (scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1) : '—';

  return (
    <div className="space-y-5">
      <Link to={`${base}/tests`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
        <ArrowLeft size={14} /> All tests
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {test.subject && (
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-brand-700">
              {test.subject_code ? `${test.subject_code} · ` : ''}{test.subject}
            </p>
          )}
          <h1 className="font-display text-2xl font-bold">{test.name}</h1>
          <p className="text-sm text-black/55">
            {test.duration_minutes ? `${test.duration_minutes} min · ` : ''}
            {test.total_marks} total marks
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => downloadCsv(`/tests/${id}/export`, `${test.name}-results.csv`).catch((e) => toast.error(e.message))}
          >
            <Download size={14} /> CSV
          </button>
          {canRelease && !test.results_released && (
            <button type="button" className="btn-primary" onClick={release}>
              <Megaphone size={14} /> Release results
            </button>
          )}
          {test.results_released && <StatusBadge status="published" />}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Attempted" value={rows.length} icon={Users} />
        <StatCard label="In progress" value={inProgressCount} icon={Clock} tone="amber" />
        <StatCard label="Submitted" value={submittedCount} icon={CheckCircle2} />
        <StatCard
          label="Avg. score"
          value={avgScore === '—' ? '—' : `${avgScore}/${test.total_marks}`}
          hint={scored.length > 0 ? `High ${Math.max(...scored)} · Low ${Math.min(...scored)}` : 'Awaiting submissions'}
          tone="indigo"
        />
      </div>

      <div className="card space-y-4">
        {rows.length > 0 && (
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex flex-wrap rounded-xl bg-black/[0.04] p-1 self-start">
              {['all', 'in_progress', 'submitted', 'auto_submitted'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    statusFilter === tab ? 'bg-white text-ink shadow-sm' : 'text-black/55 hover:text-ink'
                  }`}
                >
                  {tab.replace('_', ' ')}
                </button>
              ))}
            </div>
            <div className="relative sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
              <input
                className="input !py-1.5 !pl-8 !text-xs"
                placeholder="Search roll no. or student..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        )}

        {rows.length === 0 ? (
          <EmptyState title="No one has started yet" text="This page refreshes every few seconds." />
        ) : filteredRows.length === 0 ? (
          <EmptyState title="No matching attempts" text="Adjust your filter or search query." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/[0.06]">
            <table className="w-full">
              <thead className="bg-paper/70">
                <tr>
                  <th className="th">Student</th>
                  <th className="th">Roll no.</th>
                  <th className="th">Login</th>
                  <th className="th">Status</th>
                  <th className="th">Submitted</th>
                  <th className="th">Time spent</th>
                  <th className="th text-right">Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {filteredRows.map((r) => (
                  <tr key={r.roll_number} className="hover:bg-paper/40">
                    <td className="td font-medium">{r.full_name}</td>
                    <td className="td font-mono text-xs">{r.roll_number}</td>
                    <td className="td font-mono text-xs tabular-nums">{fmtTime(r.login_time)}</td>
                    <td className="td"><StatusBadge status={r.status} /></td>
                    <td className="td font-mono text-xs tabular-nums">{fmtTime(r.submitted_time)}</td>
                    <td className="td font-mono text-xs tabular-nums">{fmtDuration(r.time_spent_seconds)}</td>
                    <td className="td text-right font-mono font-semibold tabular-nums">
                      {r.marks_obtained != null ? `${r.marks_obtained}/${test.total_marks}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
