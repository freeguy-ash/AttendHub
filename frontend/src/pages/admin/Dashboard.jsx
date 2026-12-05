import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, CalendarCheck, ClipboardList, Download, GraduationCap, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { downloadCsv } from '../../utils/download';
import { fmtDate } from '../../utils/formatTime';

const TOOLTIP_CONTENT_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid rgba(18, 35, 31, 0.1)',
  borderRadius: '12px',
  boxShadow: '0 4px 14px rgba(18, 35, 31, 0.08)',
  fontSize: '12px',
};

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch('/reports/summary');
  const sessions = useFetch('/sessions');
  const [studentTab, setStudentTab] = useState('low'); // 'low' | 'all'
  const [query, setQuery] = useState('');

  const studentRows = useMemo(() => {
    if (!data) return [];
    const base = studentTab === 'low' ? data.low_attendance : (data.students || data.low_attendance);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.roll_number.toLowerCase().includes(q) ||
        s.full_name.toLowerCase().includes(q) ||
        (s.section || '').toLowerCase().includes(q)
    );
  }, [data, studentTab, query]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { totals, attendance_by_subject, test_performance } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Reports &amp; Analytics</h1>
          <p className="text-sm text-black/55">Institution-wide attendance compliance and test performance.</p>
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => downloadCsv('/reports/attendance/export', 'attendance-report.csv').catch((e) => toast.error(e.message))}
        >
          <Download size={14} /> Attendance CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Students" value={totals.students} icon={GraduationCap} />
        <StatCard label="Subjects" value={totals.subjects} icon={BookOpen} tone="amber" />
        <StatCard label="Tests" value={totals.tests} icon={ClipboardList} tone="indigo" />
        <StatCard label="Sessions today" value={totals.sessions_today} icon={CalendarCheck} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-display text-lg font-semibold">Subject-wise attendance (%)</h2>
          {attendance_by_subject.length === 0 ? (
            <EmptyState title="No attendance data yet" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendance_by_subject}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(18,35,31,0.08)" />
                  <XAxis dataKey="subject" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} fontSize={12} tickLine={false} axisLine={false} unit="%" />
                  <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} formatter={(v) => [`${v}%`, 'Attendance']} />
                  <Bar dataKey="percentage" fill="#0f7a69" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="mb-3 font-display text-lg font-semibold">Test-wise marks</h2>
          {test_performance.length === 0 ? (
            <EmptyState title="No test results yet" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={test_performance}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(18,35,31,0.08)" />
                  <XAxis dataKey="test" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_CONTENT_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="highest" name="Highest" fill="#0f7a69" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="average" name="Average" fill="#e8a317" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="lowest" name="Lowest" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="card space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold">Student attendance standing</h2>
            <p className="text-xs text-black/50">Monitor students below the 75% threshold or inspect the full directory.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-black/[0.04] p-1">
              <button
                type="button"
                onClick={() => setStudentTab('low')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  studentTab === 'low' ? 'bg-white text-rose-700 shadow-sm' : 'text-black/55 hover:text-ink'
                }`}
              >
                Below 75% ({data.low_attendance.length})
              </button>
              <button
                type="button"
                onClick={() => setStudentTab('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  studentTab === 'all' ? 'bg-white text-ink shadow-sm' : 'text-black/55 hover:text-ink'
                }`}
              >
                All students ({(data.students || data.low_attendance).length})
              </button>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
              <input
                className="input !py-1.5 !pl-8 !text-xs sm:w-52"
                placeholder="Search roll no. or name..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {studentRows.length === 0 ? (
          <EmptyState
            title={studentTab === 'low' && !query ? 'Everyone is above 75%' : 'No matching students'}
            text={studentTab === 'low' && !query ? 'All students currently meet the minimum attendance threshold.' : 'Try another search query.'}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/[0.06]">
            <table className="w-full">
              <thead className="bg-paper/70">
                <tr>
                  <th className="th">Roll no.</th>
                  <th className="th">Name</th>
                  <th className="th">Section</th>
                  <th className="th">Classes</th>
                  <th className="th text-right">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {studentRows.map((s) => (
                  <tr key={s.roll_number} className="hover:bg-paper/40">
                    <td className="td font-mono text-xs font-semibold">{s.roll_number}</td>
                    <td className="td font-medium">{s.full_name}</td>
                    <td className="td text-xs text-black/60">{s.section}</td>
                    <td className="td font-mono text-xs tabular-nums">{s.attended}/{s.total}</td>
                    <td className={`td text-right font-mono font-semibold tabular-nums ${s.percentage < 75 ? 'text-rose-600' : 'text-brand-700'}`}>
                      {s.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Recent class sessions</h2>
          <p className="text-xs text-black/50">Export attendance rosters from recent sessions across sections.</p>
        </div>
        {sessions.loading ? (
          <Spinner />
        ) : !sessions.data?.length ? (
          <EmptyState title="No sessions recorded yet" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/[0.06]">
            <table className="w-full">
              <thead className="bg-paper/70">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Subject</th>
                  <th className="th">Section</th>
                  <th className="th">Turnout</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Export</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {sessions.data.map((s) => (
                  <tr key={s.id} className="hover:bg-paper/40">
                    <td className="td font-mono text-xs tabular-nums">{fmtDate(s.session_date)}</td>
                    <td className="td font-medium">{s.subject}</td>
                    <td className="td text-xs text-black/60">{s.section}</td>
                    <td className="td font-mono text-xs tabular-nums">{s.present_count}/{s.total_count}</td>
                    <td className="td"><StatusBadge status={s.status === 'closed' ? 'completed' : s.status} /></td>
                    <td className="td text-right">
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
                    </td>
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
