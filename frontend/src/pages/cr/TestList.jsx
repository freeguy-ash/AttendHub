import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Plus, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../hooks/useAuth';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { fmtDateTime } from '../../utils/formatTime';

// Shared by CR (/cr/tests) and Teacher/Admin (/admin/tests). `base` is the URL prefix.
export default function TestList({ base }) {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/tests/manage', { interval: 30000 });
  const [toDelete, setToDelete] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const canDelete = user.role === 'teacher' || user.role === 'admin';

  async function togglePublish(t) {
    try {
      await api.patch(`/tests/${t.id}/publish`, { is_published: !t.is_published });
      toast.success(t.is_published ? 'Test unpublished' : 'Test published');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function remove() {
    try {
      await api.delete(`/tests/${toDelete.id}`);
      toast.success('Test deleted');
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const tests = data || [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tests.filter((t) => {
      if (filter === 'draft' && t.is_published) return false;
      if (filter !== 'all' && filter !== 'draft' && t.status !== filter) return false;
      if (q && !t.name.toLowerCase().includes(q) && !(t.subject || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tests, filter, query]);

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Tests</h1>
          <p className="text-sm text-black/55">Manage test windows, publishing, and live student attempts.</p>
        </div>
        <Link to={`${base}/tests/new`} className="btn-primary">
          <Plus size={16} /> New test
        </Link>
      </div>

      {tests.length > 0 && (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex flex-wrap rounded-xl bg-black/[0.04] p-1 self-start">
            {['all', 'active', 'upcoming', 'expired', 'draft'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  filter === tab ? 'bg-white text-ink shadow-sm' : 'text-black/55 hover:text-ink'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40" />
            <input
              className="input !py-1.5 !pl-8 !text-xs"
              placeholder="Search by test or subject..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      )}

      {tests.length === 0 ? (
        <div className="card"><EmptyState title="No tests yet" text="Create your first test, then publish it." /></div>
      ) : filtered.length === 0 ? (
        <div className="card"><EmptyState title="No matching tests" text="Adjust your filter or search query." /></div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full">
            <thead className="bg-paper/70">
              <tr>
                <th className="th">Test</th>
                <th className="th">Window</th>
                <th className="th">Marks</th>
                <th className="th">Status</th>
                <th className="th">Visibility</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-paper/40">
                  <td className="td">
                    <p className="font-semibold text-ink">{t.name}</p>
                    <p className="text-xs text-black/50">{t.subject}</p>
                  </td>
                  <td className="td text-xs tabular-nums">
                    {fmtDateTime(t.start_time)}
                    <br />→ {fmtDateTime(t.expiry_time)}
                    <br /><span className="font-mono text-black/50">{t.duration_minutes} min</span>
                  </td>
                  <td className="td font-mono text-xs tabular-nums">
                    <b>{t.total_marks}</b> <span className="text-black/50">({t.question_count} Qs)</span>
                  </td>
                  <td className="td"><StatusBadge status={t.status} /></td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={t.is_published ? 'published' : 'draft'} />
                      <button type="button" className="btn-ghost !px-2.5 !py-1 !text-xs" onClick={() => togglePublish(t)}>
                        {t.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                    </div>
                  </td>
                  <td className="td text-right">
                    <div className="inline-flex gap-1.5">
                      <Link to={`${base}/tests/${t.id}/monitor`} className="btn-ghost !px-2.5 !py-1.5 !text-xs" aria-label="Monitor">
                        <Eye size={14} /> Monitor
                      </Link>
                      {canDelete && (
                        <button
                          type="button"
                          className="btn-ghost !px-2.5 !py-1.5 text-rose-600"
                          onClick={() => setToDelete(t)}
                          aria-label="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!toDelete} title="Delete test?" onClose={() => setToDelete(null)}>
        <p className="mb-4 text-sm text-black/60">&quot;{toDelete?.name}&quot; and all student submissions for it will be removed.</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setToDelete(null)}>Cancel</button>
          <button type="button" className="btn-danger" onClick={remove}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
