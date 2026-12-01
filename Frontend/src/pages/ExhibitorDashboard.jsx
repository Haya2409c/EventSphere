import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatDateRange } from '../utils/dates';

const statusInfo = {
  pending: { label: 'Waiting for approval', style: 'bg-amber-50 text-amber-800' },
  booked: { label: 'Confirmed', style: 'bg-[#edf3ed] text-[#2f573b]' },
};

const ExhibitorDashboard = () => {
  const { user } = useAuth();
  const [booths, setBooths] = useState([]);
  const [unread, setUnread] = useState(0);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    Promise.all([api.get('/booths/mine'), api.get('/messages/threads')])
      .then(([boothRes, threadRes]) => {
        setBooths(boothRes.data);
        setUnread(threadRes.data.reduce((sum, t) => sum + (t.unread || 0), 0));
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const booked = booths.filter((b) => b.status === 'booked');
  const pending = booths.filter((b) => b.status === 'pending');
  const totalViews = booths.reduce((sum, b) => sum + (b.views || 0), 0);
  const nextBooth = [...booked].sort((a, b) => (a.expo?.startDate || '').localeCompare(b.expo?.startDate || ''))[0];

  const stats = [
    { label: 'Confirmed booths', value: booked.length, accent: 'text-[#4338b8]' },
    { label: 'Waiting for approval', value: pending.length, accent: 'text-[#7a5f35]' },
    { label: 'Booth views', value: totalViews, accent: 'text-[#2f573b]' },
    { label: 'Unread messages', value: unread, accent: 'text-[#192334]' },
  ];

  const actions = [
    { to: '/exhibitor/profile', title: 'Company & products', text: 'Logo, description, documents and contact details.' },
    { to: '/exhibitor/booths', title: 'Booth & floor map', text: 'Request a booth, add products and booth staff.' },
    { to: '/exhibitor/messages', title: 'Messages', text: unread ? `${unread} unread message${unread === 1 ? '' : 's'}` : 'Talk to the organizer and attendees.' },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-[#192334] p-6 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-12 top-12 h-48 w-48 rounded-full bg-[#d5a35b]/20 blur-3xl" />
        <div className="relative max-w-xl">
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-[#e2bd82]/40 bg-[#e2bd82]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e2bd82]">
              {nextBooth ? `Booth ${nextBooth.boothNumber}` : 'No booth yet'}
            </span>
            {nextBooth?.expo && (
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-slate-200">{nextBooth.expo.title}</span>
            )}
          </div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            Welcome, {user?.companyName || user?.name}.{' '}
            <span className="font-serif font-normal italic text-[#e2bd82]">
              {nextBooth ? 'Your booth is confirmed.' : 'Let’s get you a booth.'}
            </span>
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            {nextBooth
              ? `${formatDateRange(nextBooth.expo?.startDate, nextBooth.expo?.endDate)} · ${nextBooth.expo?.location}`
              : 'Complete your company profile, then request a free booth on an expo floor plan.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/exhibitor/booths" className="rounded-xl bg-[#e2bd82] px-5 py-3 text-xs font-semibold text-[#192334] transition hover:bg-[#ebd09f]">
              {nextBooth ? 'Manage my booth' : 'Request a booth'}
            </Link>
            <Link to={`/exhibitors`} className="rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-semibold text-white transition hover:bg-white/10">
              See the public exhibitor list →
            </Link>
          </div>
        </div>
      </section>

      {status === 'error' && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">Could not load your dashboard. Please refresh the page.</p>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-[#e6e5e0] bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#525b65]">{stat.label}</p>
            <p className={`mt-4 text-3xl font-semibold tracking-tight ${stat.accent}`}>
              {status === 'loading' ? '…' : stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* My booths */}
        <section className="rounded-2xl border border-[#e6e5e0] bg-white p-6 lg:col-span-8" aria-labelledby="dash-booths">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="dash-booths" className="text-xl font-semibold text-[#192334]">My booths</h2>
            <Link to="/exhibitor/booths" className="text-xs font-semibold text-[#4338b8] hover:underline">Open floor map →</Link>
          </div>
          {status === 'loading' ? (
            <p className="text-sm text-[#525b65]">Loading…</p>
          ) : booths.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#c9bea9] px-4 py-8 text-center text-sm text-[#525b65]">
              No booths yet. <Link to="/exhibitor/booths" className="font-semibold text-[#4338b8] hover:underline">Request one</Link>.
            </p>
          ) : (
            <ul className="divide-y divide-[#efefeb]">
              {booths.map((b) => (
                <li key={b._id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#192334]">Booth {b.boothNumber} · {b.expo?.title}</p>
                    <p className="text-xs text-[#525b65]">
                      {b.floorSection} · {formatDateRange(b.expo?.startDate, b.expo?.endDate)} · 👁 {b.views || 0} views · {b.staff?.length || 0} staff
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo[b.status]?.style}`}>
                    {statusInfo[b.status]?.label || b.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Quick links */}
        <section className="rounded-2xl border border-[#e6e5e0] bg-white p-6 lg:col-span-4" aria-labelledby="dash-actions">
          <h2 id="dash-actions" className="mb-4 text-xl font-semibold text-[#192334]">Quick links</h2>
          <ul className="space-y-3">
            {actions.map((a) => (
              <li key={a.to}>
                <Link to={a.to} className="block rounded-xl border border-[#e6e5e0] p-4 transition hover:border-[#192334]">
                  <p className="text-sm font-semibold text-[#192334]">{a.title} →</p>
                  <p className="mt-0.5 text-xs text-[#525b65]">{a.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default ExhibitorDashboard;
