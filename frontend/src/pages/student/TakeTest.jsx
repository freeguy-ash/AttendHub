import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Flag, Loader2, Timer } from 'lucide-react';
import api from '../../services/api';
import Countdown from '../../components/Countdown';
import Modal from '../../components/Modal';
import { Spinner, ErrorState } from '../../components/States';

const KEY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function TakeTest() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'error'
  const [index, setIndex] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const finished = useRef(false);

  // 1) Start (or resume) the test. The backend creates the test_session and records login_time.
  useEffect(() => {
    api
      .post(`/tests/${id}/start`)
      .then(({ data }) => {
        setSession(data);
        setAnswers(data.saved_answers || {});
      })
      .catch((e) => setError(e.message));
  }, [id]);

  // 2) Save each answer to the server straight away so nothing is lost on refresh
  const choose = useCallback(
    async (questionId, option) => {
      if (!session) return;
      setAnswers((a) => ({ ...a, [questionId]: option }));
      setSaveState('saving');
      try {
        await api.put(`/test-sessions/${session.test_session_id}/answer`, { question_id: questionId, answer: option });
        setSaveState('saved');
      } catch (e) {
        setSaveState('error');
        toast.error(`Answer not saved: ${e.message}`);
      }
    },
    [session]
  );

  // 3) Submit. The backend decides submitted vs auto_submitted using ITS clock.
  const submit = useCallback(
    async (auto = false) => {
      if (finished.current || !session) return;
      finished.current = true;
      setBusy(true);
      try {
        const { data } = await api.post(`/test-sessions/${session.test_session_id}/submit`, { auto });
        setResult(data);
        setConfirm(false);
        if (auto) toast('Time is up. Your test was submitted automatically.', { icon: '⏰' });
      } catch (e) {
        finished.current = false;
        toast.error(e.message);
      } finally {
        setBusy(false);
      }
    },
    [session]
  );

  // Keyboard shortcuts: Left/Right arrows + 1..6 or A..F to pick options
  useEffect(() => {
    if (!session || result || confirm) return;
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const q = session.questions[index];
      if (!q) return;
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      else if (e.key === 'ArrowRight') setIndex((i) => Math.min(session.questions.length - 1, i + 1));
      else {
        const numIdx = Number(e.key) - 1;
        const letterIdx = KEY_LABELS.indexOf(e.key.toUpperCase());
        const pickIdx = numIdx >= 0 && numIdx < q.options.length ? numIdx : letterIdx;
        if (pickIdx >= 0 && pickIdx < q.options.length) choose(q.id, q.options[pickIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, result, confirm, index, choose]);

  if (error)
    return (
      <div className="mx-auto max-w-md space-y-3">
        <ErrorState message={error} />
        <div className="text-center">
          <Link to="/student/tests" className="btn-ghost">Back to tests</Link>
        </div>
      </div>
    );
  if (!session) return <Spinner label="Starting test…" />;

  if (result)
    return (
      <div className="card mx-auto max-w-md space-y-4 text-center !p-8">
        <CheckCircle2 className="mx-auto text-emerald-600" size={48} />
        <h1 className="font-display text-2xl font-bold">Test submitted</h1>
        <p className="text-sm text-black/65">
          Status: <b>{result.status === 'auto_submitted' ? 'Auto-submitted (time up)' : 'Submitted'}</b>
        </p>
        <p className="rounded-xl bg-paper px-4 py-3 text-sm text-ink">
          {result.results_released ? (
            <>Score: <b className="font-mono text-brand-700">{result.marks_obtained}/{result.total_marks}</b></>
          ) : (
            'Your teacher will release the results soon.'
          )}
        </p>
        <button className="btn-primary w-full" onClick={() => navigate('/student/tests')}>
          Back to tests
        </button>
      </div>
    );

  const { questions } = session;
  const q = questions[index];
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;
  const unansweredCount = questions.length - answeredCount;
  const progressPct = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Sticky Exam Bar */}
      <div className="card sticky top-[68px] z-20 flex flex-wrap items-center justify-between gap-4 !py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {session.test.subject_code && (
              <span className="rounded-md bg-brand-100 px-2 py-0.5 font-mono text-[11px] font-bold text-brand-700">
                {session.test.subject_code}
              </span>
            )}
            <p className="truncate font-display text-base font-bold">{session.test.name}</p>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-black/55">
            <span className="font-mono tabular-nums">{answeredCount}/{questions.length} answered</span>
            <span className="inline-flex items-center gap-1">
              {saveState === 'saving' ? (
                <>
                  <Loader2 size={12} className="animate-spin text-brand-600" /> Saving…
                </>
              ) : saveState === 'error' ? (
                <span className="text-rose-600">Save failed — retry option</span>
              ) : (
                <>
                  <Check size={12} className="text-emerald-600" /> All answers saved
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-black/10 bg-paper px-3.5 py-1.5 text-lg font-bold">
            <Timer size={18} className="text-brand-700" />
            <Countdown deadline={session.deadline} serverTime={session.server_time} onExpire={() => submit(true)} />
          </div>
          <button type="button" className="btn-primary !py-2" onClick={() => setConfirm(true)}>
            Finish test
          </button>
        </div>
      </div>

      {/* Two-Column Exam Workspace */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="card space-y-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-black/50">
                Question {index + 1} of {questions.length}
              </span>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-brand-700">
                {q.marks} mark{q.marks > 1 ? 's' : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFlagged((f) => ({ ...f, [q.id]: !f[q.id] }))}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                flagged[q.id]
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-black/10 bg-white text-black/55 hover:bg-black/5'
              }`}
            >
              <Flag size={13} /> {flagged[q.id] ? 'Flagged' : 'Flag for review'}
            </button>
          </div>

          <h2 className="text-lg font-semibold leading-snug text-ink">{q.question_text}</h2>

          <div className="space-y-2.5">
            {q.options.map((opt, optIdx) => {
              const selected = answers[q.id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => choose(q.id, opt)}
                  className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition ${
                    selected
                      ? 'border-brand-600 bg-brand-50 font-semibold text-ink shadow-xs'
                      : 'border-black/10 bg-white hover:border-black/20 hover:bg-paper/70'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      selected ? 'bg-brand-600 text-white' : 'bg-black/[0.06] text-black/60'
                    }`}
                  >
                    {KEY_LABELS[optIdx] || optIdx + 1}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-black/[0.06] pt-4">
            <button type="button" className="btn-ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="hidden text-xs text-black/40 sm:inline">Shortcuts: A–D or ← / →</span>
            {index < questions.length - 1 ? (
              <button type="button" className="btn-primary" onClick={() => setIndex(index + 1)}>
                Next <ChevronRight size={16} />
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => setConfirm(true)}>
                Review &amp; finish
              </button>
            )}
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <aside className="card space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Question navigator</h3>
            <span className="font-mono text-xs font-semibold text-brand-700 tabular-nums">{progressPct}%</span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
            <div className="h-full rounded-full bg-brand-600 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((item, i) => {
              const isCurrent = i === index;
              const isAnswered = Boolean(answers[item.id]);
              const isFlagged = Boolean(flagged[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`relative flex h-10 items-center justify-center rounded-xl font-mono text-sm font-bold transition ${
                    isCurrent
                      ? 'bg-brand-600 text-white ring-2 ring-brand-600/30 ring-offset-1'
                      : isAnswered
                        ? 'bg-brand-100 text-brand-800 hover:bg-brand-100/80'
                        : 'border border-black/10 bg-white text-black/60 hover:bg-paper'
                  }`}
                >
                  {i + 1}
                  {isFlagged && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-500" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] pt-3 text-xs text-black/60">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-brand-100" /> Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border border-black/15 bg-white" /> Left ({unansweredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-brand-600" /> Current
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-amber-500" /> Flagged ({flaggedCount})
            </div>
          </div>
        </aside>
      </div>

      <Modal open={confirm} title="Submit test?" onClose={() => setConfirm(false)}>
        <div className="mb-4 space-y-2 text-sm text-black/65">
          <p>
            You answered <b className="font-mono">{answeredCount}</b> of <b className="font-mono">{questions.length}</b> questions.
          </p>
          {unansweredCount > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              {unansweredCount} question{unansweredCount > 1 ? 's are' : ' is'} still unanswered.
            </p>
          )}
          {flaggedCount > 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              You have {flaggedCount} flagged question{flaggedCount > 1 ? 's' : ''} marked for review.
            </p>
          )}
          <p className="text-xs text-black/50">You cannot change answers after submitting.</p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>Keep working</button>
          <button type="button" className="btn-primary" disabled={busy} onClick={() => submit(false)}>
            {busy && <Loader2 className="animate-spin" size={14} />} Submit now
          </button>
        </div>
      </Modal>
    </div>
  );
}
