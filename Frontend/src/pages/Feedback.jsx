import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const MAX_COMMENT = 2000;
const EMPTY_FORM = { type: 'suggestion', rating: 0, expo: '', comment: '' };

const formatSent = (value) =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const Stars = ({ value }) => (
  <span className="text-sm text-[#b8862f]" aria-label={`${value} out of 5 stars`}>
    {'★'.repeat(value)}
    <span className="text-[#d9d4c8]">{'★'.repeat(5 - value)}</span>
  </span>
);

// One sent feedback with the admin's reply (or "waiting")
const FeedbackItem = ({ item }) => {
  const isIssue = item.type === 'issue';
  return (
    <li className="space-y-3 rounded-2xl border border-[#e6e5e0] bg-white p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
            isIssue ? 'bg-red-50 text-red-800' : 'bg-[#f3f0e9] text-[#7a5f35]'
          }`}
        >
          {isIssue ? 'Issue' : 'Suggestion'}
        </span>
        <Stars value={item.rating} />
        <span className="text-[#525b65]">{item.expo?.title || 'General'}</span>
        <span className="text-[#525b65]">{formatSent(item.createdAt)}</span>
      </div>
      <p className="whitespace-pre-line break-words text-sm text-[#192334]">{item.comment}</p>
      {item.adminReply ? (
        <div className="rounded-xl border-l-4 border-[#192334] bg-[#f7f6f2] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#525b65]">Reply from the organizers</p>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-[#192334]">{item.adminReply}</p>
        </div>
      ) : (
        <p className="text-xs italic text-[#525b65]">⏳ Waiting for a reply</p>
      )}
    </li>
  );
};

const Feedback = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [expos, setExpos] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [form, setForm] = useState(EMPTY_FORM);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let ignore = false;
    Promise.all([api.get('/feedback/mine'), api.get('/expos')])
      .then(([mine, allExpos]) => {
        if (ignore) return;
        setItems(mine.data);
        setExpos(allExpos.data);
        setStatus('ready');
      })
      .catch(() => !ignore && setStatus('error'));
    return () => {
      ignore = true;
    };
  }, []);

  const update = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setSuccess('');
  };

  const comment = form.comment.trim();
  const canSend = form.rating > 0 && comment.length > 0 && !sending;

  const submit = async (e) => {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError('');
    try {
      const { data } = await api.post('/feedback', {
        type: form.type,
        rating: form.rating,
        comment,
        expo: form.expo || null,
      });
      // Server sends the expo as an ID; add the title so the list shows it
      const expo = expos.find((x) => x._id === data.feedback.expo);
      setItems((list) => [{ ...data.feedback, expo: expo ? { _id: expo._id, title: expo.title } : null }, ...list]);
      setForm(EMPTY_FORM);
      setSuccess(data.message || 'Thank you for your feedback!');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send your feedback. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const fieldClass =
    'w-full rounded-xl border border-[#d9d4c8] bg-white px-3.5 py-2.5 text-sm text-[#192334] focus:border-[#192334] focus:outline-none focus:ring-2 focus:ring-[#192334]/15';

  return (
    <div className="space-y-6 pb-12">
      <section className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-6 sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
          {user?.role === 'exhibitor' ? 'Exhibitor' : 'My Visit'}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Send <span className="font-serif italic text-[#B45309]">Feedback</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#475569]">
          Share an idea or tell us about a problem. The organizers read every message and reply here.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Form */}
        <form onSubmit={submit} noValidate className="h-fit space-y-5 rounded-2xl border border-[#e6e5e0] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#192334]">New feedback</h2>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-[#192334]">What is it?</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'suggestion', label: '💡 Suggestion' },
                { value: 'issue', label: '⚠️ Issue' },
              ].map((t) => (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={form.type === t.value}
                  onClick={() => update('type', t.value)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    form.type === t.value
                      ? 'bg-[#192334] text-white'
                      : 'border border-[#d9d4c8] bg-white text-[#192334] hover:bg-[#f7f6f2]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-[#192334]">
              Rating <span className="text-[#525b65]">(required)</span>
            </legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  aria-pressed={form.rating === n}
                  onClick={() => update('rating', n)}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg text-2xl transition hover:bg-[#f7f6f2] ${
                    n <= form.rating ? 'text-[#b8862f]' : 'text-[#948c7d]'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="fb-expo" className="mb-2 block text-sm font-medium text-[#192334]">About</label>
            <select id="fb-expo" value={form.expo} onChange={(e) => update('expo', e.target.value)} className={fieldClass}>
              <option value="">General (the whole site)</option>
              {expos.map((x) => (
                <option key={x._id} value={x._id}>{x.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fb-comment" className="mb-2 block text-sm font-medium text-[#192334]">
              Your message <span className="text-[#525b65]">(required)</span>
            </label>
            <textarea
              id="fb-comment"
              rows={5}
              maxLength={MAX_COMMENT}
              value={form.comment}
              onChange={(e) => update('comment', e.target.value)}
              placeholder={form.type === 'issue' ? 'What went wrong? What page were you on?' : 'What could we do better?'}
              className={`${fieldClass} resize-y`}
            />
            <p className="mt-1 text-right text-xs text-[#525b65]">{form.comment.length} / {MAX_COMMENT}</p>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}

          <button
            type="submit"
            disabled={!canSend}
            className="w-full rounded-xl bg-[#192334] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2b3d55] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? 'Sending…' : 'Send feedback'}
          </button>
          {!canSend && !sending && (
            <p className="-mt-3 text-center text-xs text-[#525b65]">Pick a rating and write a message to send.</p>
          )}
        </form>

        {/* My feedback */}
        <section aria-labelledby="mine-heading">
          <h2 id="mine-heading" className="mb-3 text-lg font-semibold text-[#192334]">
            My feedback {status === 'ready' && <span className="text-sm font-normal text-[#525b65]">({items.length})</span>}
          </h2>
          {status === 'loading' ? (
            <p className="py-14 text-center text-sm text-[#525b65]">Loading your feedback…</p>
          ) : status === 'error' ? (
            <p className="py-14 text-center text-sm text-red-800">Could not load your feedback. Please refresh the page.</p>
          ) : items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-5 py-8 text-center text-sm text-[#525b65]">
              You haven't sent any feedback yet. Replies from the organizers will show here.
            </p>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => <FeedbackItem key={item._id} item={item} />)}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default Feedback;
