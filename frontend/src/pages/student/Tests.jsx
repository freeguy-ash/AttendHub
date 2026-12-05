import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, Eye, XCircle } from 'lucide-react';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { Spinner, ErrorState, EmptyState } from '../../components/States';
import { fmtDateTime, fmtDuration } from '../../utils/formatTime';

// status from backend (server time): upcoming | active | expired | completed
export default function StudentTests() {
  const { data, loading, error, reload } = useFetch('/tests', { interval: 30000 });
  const [filter, setFilter] = useState('all');
  const [review, setReview] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  async function openReview(testId) {
    setReviewLoading(true);
    try {
      const { data: rev } = await api.get(`/tests/${testId}/review`);
      setReview(rev);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setReviewLoading(false);
    }
  }

  const tests = data || [];
  const counts = useMemo(() => {
    const c = { all: tests.length, active: 0, upcoming: 0, completed: 0, expired: 0 };
    tests.forEach((t) => {
      if (c[t.status] !== undefined) c[t.status] += 1;
    });
    return c;
  }, [tests]);

  const filtered = useMemo(
    () => (filter === 'all' ? tests : tests.filter((t) => t.status === filter)),
    [tests, filter]
  );

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (tests.length === 0) return <EmptyState title="No tests yet" text="Published tests for your class will show here." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="font-display text-2xl font-bold">Tests</h1>
        <div className="inline-flex flex-wrap rounded-xl bg-black/[0.04] p-1">
          {['all', 'active', 'upcoming', 'completed', 'expired'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filter === tab ? 'bg-white text-ink shadow-sm' : 'text-black/55 hover:text-ink'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card"><EmptyState title={`No ${filter} tests`} text="Check another status tab." /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((t) => (
            <div key={t.id} className="card flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                      {t.subject_code ? `${t.subject_code} · ` : ''}
                      {t.subject}
                    </p>
                    <h2 className="mt-0.5 font-display text-lg font-semibold">{t.name}</h2>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
                {t.description && <p className="text-sm text-black/70">{t.description}</p>}
                <dl className="grid grid-cols-2 gap-2 rounded-xl bg-paper/70 p-3 text-xs text-black/65">
                  <div><dt className="font-semibold text-black/45">Opens</dt><dd className="mt-0.5">{fmtDateTime(t.start_time)}</dd></div>
                  <div><dt className="font-semibold text-black/45">Closes</dt><dd className="mt-0.5">{fmtDateTime(t.expiry_time)}</dd></div>
                  <div><dt className="font-semibold text-black/45">Duration</dt><dd className="mt-0.5 font-mono">{t.duration_minutes} min</dd></div>
                  <div><dt className="font-semibold text-black/45">Marks</dt><dd className="mt-0.5 font-mono">{t.total_marks} ({t.question_count} Qs)</dd></div>
                </dl>
              </div>

              {t.status === 'completed' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-sm text-indigo-900">
                  <span>
                    {t.results_released ? (
                      <>
                        Your score: <b className="font-mono">{t.marks_obtained}/{t.total_marks}</b>
                      </>
                    ) : (
                      'Submitted. Result not released yet.'
                    )}
                  </span>
                  {t.results_released && (
                    <button
                      type="button"
                      onClick={() => openReview(t.id)}
                      disabled={reviewLoading}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-sm hover:bg-indigo-100/60"
                    >
                      <Eye size={13} /> Review
                    </button>
                  )}
                </div>
              )}

              {t.status === 'active' && (
                <Link to={`/student/tests/${t.id}/take`} className="btn-primary w-full">
                  {t.in_progress ? `Resume test (${t.answered_count}/${t.question_count})` : 'Start test'}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={!!review} title={review ? `${review.test.name} — Answer Review` : 'Answer Review'} onClose={() => setReview(null)}>
        {review && (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper p-3 text-sm">
              <span>
                Score: <b className="font-mono text-brand-700">{review.result.marks_obtained}/{review.result.total_marks}</b>
              </span>
              <span className="font-mono text-xs text-black/55">
                Time: {fmtDuration(review.result.time_spent_seconds)}
              </span>
            </div>
            <div className="space-y-3">
              {review.questions.map((q, i) => (
                <div key={q.id} className="rounded-xl border border-black/[0.08] p-3.5 text-sm">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-black/50">Question {i + 1}</span>
                    <span className={`inline-flex items-center gap-1 font-semibold ${q.is_correct ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {q.is_correct ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      {q.marks_awarded}/{q.marks}
                    </span>
                  </div>
                  <p className="font-medium text-ink">{q.question_text}</p>
                  <div className="mt-2 space-y-1 text-xs">
                    <p className={q.is_correct ? 'text-emerald-700' : 'text-rose-700'}>
                      Your answer: <b>{q.student_answer ?? 'Not answered'}</b>
                    </p>
                    {!q.is_correct && (
                      <p className="text-emerald-700">
                        Correct answer: <b>{q.correct_answer}</b>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
