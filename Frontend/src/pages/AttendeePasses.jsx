import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatDateRange, todayISO } from '../utils/dates';

const AttendeePasses = () => {
  const { user } = useAuth();
  const [expos, setExpos] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [activeTab, setActiveTab] = useState('Active'); // 'Active' | 'Past' | 'All'
  const [search, setSearch] = useState('');
  const [viewPass, setViewPass] = useState(null);

  // Expos this attendee registered for (one pass each)
  useEffect(() => {
    api.get('/attendee/my-expos')
      .then(({ data }) => {
        setExpos(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const passId = user?.digitalPassId || '—';
  const hasPassId = Boolean(user?.digitalPassId);
  const today = todayISO();
  const isPast = (expo) => (expo.endDate || expo.startDate) < today;

  const activeCount = expos.filter((expo) => !isPast(expo)).length;
  const pastCount = expos.length - activeCount;

  const filteredExpos = expos.filter((expo) => {
    const matchesTab =
      activeTab === 'All' || (activeTab === 'Past' ? isPast(expo) : !isPast(expo));
    const q = search.trim().toLowerCase();
    const matchesSearch = `${expo.title} ${expo.location} ${expo.theme}`.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const handleDownloadPass = (expo) => {
    const passText = [
      '========================================',
      '        EVENTSPHERE DIGITAL PASS        ',
      '========================================',
      `Pass ID     : ${passId}`,
      `Expo        : ${expo.title}`,
      `Attendee    : ${user?.name} (${user?.email})`,
      `Dates       : ${formatDateRange(expo.startDate, expo.endDate)}`,
      `Venue       : ${expo.location}`,
      '========================================',
      'Show this Pass ID at the entrance.',
    ].join('\n');

    const blob = new Blob([passText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${passId}_${expo.title.replace(/[^a-z0-9]+/gi, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12 w-full min-w-0">
      {/* Header */}
      <div className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-[#B45309]/30 bg-white px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
            Attendee Wallet
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
            My Event <span className="font-serif italic text-[#B45309]">Passes</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#475569]">
            Show your QR code or Pass ID at the venue entrance for hall access.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#C7D2FE] bg-white px-4 py-3 text-xs">
          <div>
            <span className="text-[#475569] block">Active Passes</span>
            <strong className="text-lg font-bold text-[#B45309]">{activeCount}</strong>
          </div>
          <span className="h-8 w-px bg-[#C7D2FE]" />
          <div>
            <span className="text-[#475569] block">Past Events</span>
            <strong className="text-lg font-bold text-[#0F172A]">{pastCount}</strong>
          </div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="rounded-2xl border border-[#e6e5e0] bg-white p-4 shadow-[0_6px_22px_rgba(25,35,52,0.04)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-[#e6e5e0] bg-[#fafaf8] p-1 self-start">
          {[
            { key: 'Active', label: `Active (${activeCount})` },
            { key: 'Past', label: `Past (${pastCount})` },
            { key: 'All', label: `All (${expos.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.key ? 'bg-[#192334] text-[#e2bd82]' : 'text-[#525b65] hover:text-[#192334]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by expo name or venue..."
          aria-label="Search passes"
          className="w-full sm:w-80 rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2 text-xs sm:text-sm text-[#192334] placeholder:text-[#687078] outline-none focus:border-[#192334] focus:bg-white"
        />
      </div>

      {/* Passes List */}
      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading your passes…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load your passes. Please refresh the page.</p>
      ) : expos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c9bea9] bg-white py-14 px-6 text-center">
          <p className="text-base font-semibold text-[#192334]">No passes yet</p>
          <p className="mt-1 text-xs text-[#525b65]">Reserve a free pass for an expo and it will show here.</p>
          <Link to="/expos" className="mt-4 inline-block rounded-xl bg-[#192334] px-4 py-2 text-xs font-semibold text-[#e2bd82]">
            Browse Expos
          </Link>
        </div>
      ) : filteredExpos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c9bea9] bg-white py-14 px-6 text-center">
          <p className="text-base font-semibold text-[#192334]">No passes found</p>
          <p className="mt-1 text-xs text-[#525b65]">Try another tab or clear your search.</p>
          <button
            type="button"
            onClick={() => { setActiveTab('All'); setSearch(''); }}
            className="mt-4 rounded-xl bg-[#192334] px-4 py-2 text-xs font-semibold text-[#e2bd82]"
          >
            Show all passes
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredExpos.map((expo) => {
            const past = isPast(expo);
            return (
              <article
                key={expo._id}
                className={`rounded-2xl border bg-white shadow-[0_8px_26px_rgba(25,35,52,0.05)] overflow-hidden ${
                  past ? 'border-[#e6e5e0]' : 'border-[#e2bd82]/70'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Left: pass details */}
                  <div className="lg:col-span-8 p-6 flex flex-col justify-between space-y-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-full bg-[#192334] px-3 py-0.5 text-[11px] font-semibold text-[#e2bd82]">
                          Free Visitor Pass
                        </span>
                        <span
                          className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                            past
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-[#edf3ed] text-[#2f573b] border-[#b7d4bf]'
                          }`}
                        >
                          {past ? 'Past event' : 'Confirmed'}
                        </span>
                      </div>

                      <h2 className="mt-3 text-xl sm:text-2xl font-semibold text-[#192334]">{expo.title}</h2>
                      <p className="mt-1 text-xs sm:text-sm text-[#525b65]">{expo.description}</p>

                      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#e6e5e0] bg-[#fafaf8] p-4 text-xs">
                        <div>
                          <span className="text-[#687078] block">Event Dates</span>
                          <strong className="text-[#192334] text-sm mt-0.5 block">
                            📅 {formatDateRange(expo.startDate, expo.endDate)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#687078] block">Venue</span>
                          <strong className="text-[#192334] text-sm mt-0.5 block">📍 {expo.location}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setViewPass(expo)}
                        className="rounded-xl bg-[#192334] px-4 py-2.5 text-xs font-semibold text-[#e2bd82] transition hover:bg-[#24324a]"
                      >
                        View Pass
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPass(expo)}
                        className="rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-4 py-2.5 text-xs font-semibold text-[#192334] transition hover:border-[#192334] hover:bg-white"
                      >
                        ↓ Download Pass
                      </button>
                      <Link
                        to={`/expos/${expo._id}`}
                        className="rounded-xl border border-[#dfd5c3] bg-[#f3f0e9] px-4 py-2.5 text-xs font-semibold text-[#7a5f35] transition hover:bg-[#e2bd82]/30"
                      >
                        Expo details & schedule
                      </Link>
                    </div>
                  </div>

                  {/* Right: ticket stub with pass ID */}
                  <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-dashed border-[#c9bea9] bg-[#f3f0e9]/65 p-6 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7a5f35] mb-3">
                      Show at Entrance
                    </span>
                    {hasPassId && (
                      <div className="mb-3 rounded-lg border border-[#e6e5e0] bg-white p-2">
                        <QRCodeSVG value={passId} size={104} fgColor="#192334" title={`QR code for pass ${passId}`} />
                      </div>
                    )}
                    <p className="font-mono text-lg font-bold tracking-wider text-[#192334] bg-white px-4 py-2 rounded-lg border border-[#e6e5e0]">
                      {passId}
                    </p>
                    <p className="mt-2 text-[11px] text-[#525b65]">
                      Attendee: <strong className="text-[#192334]">{user?.name}</strong>
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full pass modal */}
      {viewPass && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192334]/65 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => setViewPass(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pass for ${viewPass.title}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#e2bd82]/60 bg-white shadow-2xl overflow-hidden my-auto"
          >
            <div className="bg-[#192334] px-6 py-5 text-white flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-[#e2bd82] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#192334]">
                  Free Visitor Pass
                </span>
                <h3 className="mt-2 text-lg font-semibold leading-snug">{viewPass.title}</h3>
                <p className="text-xs text-slate-300 mt-0.5">{formatDateRange(viewPass.startDate, viewPass.endDate)}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewPass(null)}
                aria-label="Close"
                className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/20"
              >
                ✕
              </button>
            </div>

            <div className="p-6 bg-[#fafaf8] flex flex-col items-center text-center border-b border-dashed border-[#c9bea9]">
              {hasPassId && (
                <div className="mb-4 rounded-xl border border-[#e6e5e0] bg-white p-3">
                  <QRCodeSVG value={passId} size={176} fgColor="#192334" title={`QR code for pass ${passId}`} />
                </div>
              )}
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7a5f35]">Pass ID</span>
              <p className="mt-2 font-mono text-2xl font-bold tracking-widest text-[#192334]">{passId}</p>
            </div>

            <div className="p-6 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-[#687078]">Attendee Name</span>
                <strong className="text-[#192334]">{user?.name}</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687078]">Venue</span>
                <strong className="text-[#192334] text-right">{viewPass.location}</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687078]">Theme</span>
                <strong className="text-[#192334]">{viewPass.theme}</strong>
              </div>

              <div className="pt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDownloadPass(viewPass)}
                  className="flex-1 rounded-xl bg-[#192334] py-2.5 text-xs font-semibold text-[#e2bd82] hover:bg-[#24324a]"
                >
                  ↓ Download Pass
                </button>
                <button
                  type="button"
                  onClick={() => setViewPass(null)}
                  className="rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-xs font-semibold text-[#192334]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendeePasses;
