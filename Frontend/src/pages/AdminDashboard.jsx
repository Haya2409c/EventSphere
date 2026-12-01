import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDate } from '../utils/dates';

// One-hue horizontal bars for a ranked list (no chart library needed)
// items: [{ key, label, sub, value }]
const BarList = ({ items, unit, empty }) => {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-[#525b65]">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key} title={`${item.label}: ${item.value} ${unit}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-[#192334]">
              {item.label}
              {item.sub && <span className="ml-1.5 text-xs font-normal text-[#525b65]">{item.sub}</span>}
            </span>
            <span className="shrink-0 tabular-nums text-xs font-semibold text-[#192334]">{item.value} {unit}</span>
          </div>
          <div className="mt-1.5 h-2 w-full rounded-[4px] bg-[#efeee9]" aria-hidden="true">
            <div className="h-2 rounded-[4px] bg-[#5145CD]" style={{ width: `${(item.value / max) * 100}%`, minWidth: item.value ? 4 : 0 }} />
          </div>
        </li>
      ))}
    </ul>
  );
};

const Card = ({ title, children, action }) => (
  <section className="rounded-2xl border border-[#e6e5e0] bg-white p-6" aria-label={title}>
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold text-[#192334]">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const boothStatus = [
  { key: 'available', label: 'Available', dot: 'bg-[#5145CD]' },
  { key: 'pending', label: 'Requested', dot: 'bg-amber-500' },
  { key: 'booked', label: 'Booked', dot: 'bg-slate-500' },
];

// One feedback row with its reply box
const FeedbackItem = ({ item, onSaved }) => {
  const [reply, setReply] = useState(item.adminReply || '');
  const [state, setState] = useState(null); // null | saving | saved | error text

  const save = async () => {
    if (!reply.trim()) {
      setState('Write a reply first.');
      return;
    }
    setState('saving');
    try {
      const { data } = await api.patch(`/feedback/${item._id}/reply`, { adminReply: reply.trim() });
      onSaved({ ...item, adminReply: data.feedback.adminReply });
      setState('saved');
    } catch (err) {
      setState(err.response?.data?.message || 'Could not save the reply.');
    }
  };

  const isIssue = item.type === 'issue';
  return (
    <li className="relative rounded-2xl border border-[#e6e5e0] bg-white p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-0.5 font-semibold ${isIssue ? 'bg-red-50 text-red-800' : 'bg-[#5145CD]/10 text-[#4338b8]'}`}>
          {isIssue ? '⚠ Issue' : '💡 Suggestion'}
        </span>
        <span className="font-semibold text-[#192334]" aria-label={`${item.rating} out of 5 stars`}>
          {'★'.repeat(item.rating)}<span className="text-[#c9c7bf]">{'★'.repeat(5 - item.rating)}</span>
        </span>
        <span className="text-[#525b65]">
          {item.user?.name || 'Deleted user'} ({item.user?.role}) · {item.expo?.title || 'General'} · {formatDate(item.createdAt?.slice(0, 10))}
        </span>
        {!item.adminReply && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">Needs reply</span>}
      </div>
      <p className="mt-2 text-sm leading-6 text-[#192334]">{item.comment}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
        <label className="sr-only" htmlFor={`reply-${item._id}`}>Reply to {item.user?.name}</label>
        <textarea id={`reply-${item._id}`} rows={2} maxLength={2000} value={reply}
          onChange={(e) => { setReply(e.target.value); setState(null); }}
          placeholder="Write a reply…"
          className="w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2 text-sm text-[#192334] outline-none focus:border-[#192334] focus:bg-white" />
        <button type="button" onClick={save} disabled={state === 'saving'}
          className="shrink-0 rounded-xl bg-[#192334] px-4 py-2.5 text-xs font-semibold text-[#e2bd82] hover:bg-[#24324a] disabled:opacity-60">
          {state === 'saving' ? 'Saving…' : item.adminReply ? 'Update reply' : 'Send reply'}
        </button>
      </div>
      {state && state !== 'saving' && (
        <p role="status" className={`mt-1.5 text-xs font-semibold ${state === 'saved' ? 'text-[#2f573b]' : 'text-red-800'}`}>
          {state === 'saved' ? '✓ Reply saved — the user sees it on their feedback page' : state}
        </p>
      )}
    </li>
  );
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [filter, setFilter] = useState('open'); // open | replied | all

  useEffect(() => {
    Promise.all([api.get('/admin/analytics'), api.get('/feedback')])
      .then(([a, f]) => {
        setStats(a.data);
        setFeedback(f.data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const updateFeedback = (updated) =>
    setFeedback((list) => list.map((f) => (f._id === updated._id ? updated : f)));

  if (status !== 'ready') {
    return (
      <p className={`py-20 text-center text-sm ${status === 'error' ? 'text-red-800' : 'text-[#525b65]'}`}>
        {status === 'error' ? 'Could not load the dashboard. Please refresh the page.' : 'Loading dashboard…'}
      </p>
    );
  }

  const { usersByRole, registrationsPerExpo, boothsByStatus, topSessions, topBooths } = stats;
  const totalBooths = boothsByStatus.available + boothsByStatus.pending + boothsByStatus.booked;
  const openCount = feedback.filter((f) => !f.adminReply).length;
  const shownFeedback = feedback.filter((f) =>
    filter === 'all' || (filter === 'open' ? !f.adminReply : !!f.adminReply)
  );

  const tiles = [
    { label: 'Attendees', value: usersByRole.attendee, note: 'registered accounts' },
    { label: 'Exhibitors', value: usersByRole.exhibitor, note: 'all, incl. pending' },
    { label: 'Expos', value: registrationsPerExpo.length, note: `${registrationsPerExpo.reduce((s, e) => s + e.registrations, 0)} passes reserved` },
    {
      label: 'Feedback rating',
      value: stats.feedback.averageRating == null ? '—' : `${stats.feedback.averageRating} ★`,
      note: `from ${stats.feedback.count} review${stats.feedback.count === 1 ? '' : 's'}`,
    },
  ];

  return (
    <div className="space-y-6 pb-12 w-full min-w-0">
      {/* Header */}
      <div className="rounded-2xl bg-[#192334] px-6 py-5 text-white shadow-[0_12px_28px_rgba(25,35,52,0.12)]">
        <span className="inline-block rounded-full border border-[#e2bd82]/35 bg-[#e2bd82]/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e2bd82]">
          Organizer Overview
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
          Analytics &amp; <span className="font-serif italic text-[#e2bd82]">Feedback</span>
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-300">Live counts from the database, and what people tell you.</p>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl bg-[#192334] p-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">{t.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-[#e2bd82]">{t.value}</p>
            <p className="mt-1 text-xs text-slate-300">{t.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Registrations per expo" action={<Link to="/admin/expos" className="text-xs font-semibold text-[#4338b8] hover:underline">Manage expos →</Link>}>
          <BarList unit="passes" empty="No expos yet."
            items={registrationsPerExpo.map((e) => ({ key: e._id, label: e.title, value: e.registrations }))} />
        </Card>

        <Card title="Booths by status" action={<Link to="/admin/exhibitors" className="text-xs font-semibold text-[#4338b8] hover:underline">Booth requests →</Link>}>
          {totalBooths === 0 ? (
            <p className="py-6 text-center text-sm text-[#525b65]">No booths yet.</p>
          ) : (
            <>
              {/* one stacked bar, 2px gaps between parts */}
              <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-[4px]" role="img"
                aria-label={boothStatus.map((s) => `${s.label} ${boothsByStatus[s.key]}`).join(', ')}>
                {boothStatus.filter((s) => boothsByStatus[s.key] > 0).map((s) => (
                  <div key={s.key} className={s.dot} style={{ width: `${(boothsByStatus[s.key] / totalBooths) * 100}%` }}
                    title={`${s.label}: ${boothsByStatus[s.key]}`} />
                ))}
              </div>
              <ul className="mt-5 grid grid-cols-3 gap-3">
                {boothStatus.map((s) => (
                  <li key={s.key} className="rounded-xl bg-[#fafaf8] p-3">
                    <p className="flex items-center gap-1.5 text-xs text-[#525b65]">
                      <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} aria-hidden="true" /> {s.label}
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums text-[#192334]">{boothsByStatus[s.key]}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card title="Top sessions by bookmarks">
          <BarList unit="bookmarks" empty="No sessions yet."
            items={topSessions.map((s) => ({ key: s._id, label: s.title, sub: s.expo?.title, value: s.bookmarks }))} />
        </Card>

        <Card title="Top booths by views">
          <BarList unit="views" empty="No booths yet."
            items={topBooths.map((b) => ({
              key: b._id,
              label: `Booth ${b.boothNumber}`,
              sub: [b.exhibitor?.companyName || b.exhibitor?.name, b.expo?.title].filter(Boolean).join(' · '),
              value: b.views,
            }))} />
        </Card>
      </div>

      {/* Feedback */}
      <section aria-labelledby="feedback-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="feedback-heading" className="text-lg font-semibold text-[#192334]">Feedback &amp; support</h2>
          <div className="inline-flex rounded-xl border border-[#e6e5e0] bg-white p-1">
            {[
              { key: 'open', label: `Needs reply (${openCount})` },
              { key: 'replied', label: `Replied (${feedback.length - openCount})` },
              { key: 'all', label: `All (${feedback.length})` },
            ].map((t) => (
              <button key={t.key} type="button" aria-pressed={filter === t.key} onClick={() => setFilter(t.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${filter === t.key ? 'bg-[#192334] text-[#e2bd82]' : 'text-[#525b65] hover:text-[#192334]'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {shownFeedback.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-6 py-10 text-center text-sm text-[#525b65]">
            {filter === 'open' ? 'All caught up — no feedback waiting for a reply.' : 'No feedback here yet.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {shownFeedback.map((f) => <FeedbackItem key={f._id} item={f} onSaved={updateFeedback} />)}
          </ul>
        )}
      </section>
    </div>
  );
};

export default AdminDashboard;
