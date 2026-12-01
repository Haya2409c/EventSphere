import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import Modal from '../components/Modal';

const companyOf = (e) => e.companyName || e.name;
const initialsOf = (text = '') =>
  text.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

// Link to the expo page with this booth selected on the floor plan
const boothLink = (booth) => `/expos/${booth.expo._id}?booth=${encodeURIComponent(booth.boothNumber)}`;

const Logo = ({ exhibitor, size = 'h-12 w-12' }) =>
  exhibitor.logoUrl ? (
    <img src={exhibitor.logoUrl} alt="" className={`${size} shrink-0 rounded-2xl border border-[#e6e5e0] object-cover`} />
  ) : (
    <div className={`${size} flex shrink-0 items-center justify-center rounded-2xl bg-[#5145CD]/10 text-lg font-semibold text-[#4338b8]`}>
      {initialsOf(companyOf(exhibitor))}
    </div>
  );

const Exhibitors = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exhibitors, setExhibitors] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [expoId, setExpoId] = useState('all');
  const [profile, setProfile] = useState(null);
  const [messageTo, setMessageTo] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [sendState, setSendState] = useState(null); // null | sending | sent | error text

  // Search on the server, 300 ms after the user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      api.get('/exhibitors/search', { params: search.trim() ? { keyword: search.trim() } : {} })
        .then(({ data }) => {
          setExhibitors(data);
          setStatus('ready');
        })
        .catch(() => setStatus('error'));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Filters built from the results
  const categories = ['All', ...new Set(exhibitors.map((e) => e.companyCategory).filter(Boolean))];
  const expoOptions = [...new Map(exhibitors.flatMap((e) => e.booths).map((b) => [b.expo._id, b.expo.title]))];

  const shown = exhibitors.filter((e) =>
    (category === 'All' || e.companyCategory === category) &&
    (expoId === 'all' || e.booths.some((b) => b.expo._id === expoId))
  );

  const canMessage = (e) => !user || user._id !== e._id;

  const openMessage = (e) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setMessageTo(e);
    setMessageText('');
    setSendState(null);
  };

  const sendMessage = async (ev) => {
    ev.preventDefault();
    if (!messageText.trim()) return;
    setSendState('sending');
    try {
      await api.post('/messages', { to: messageTo._id, text: messageText.trim() });
      setSendState('sent');
    } catch (err) {
      setSendState(err.response?.data?.message || 'Could not send the message.');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setExpoId('all');
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f7f7f5] pt-24 sm:pt-28">
      <main className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <section className="relative mb-10 overflow-hidden rounded-[2rem] bg-[#192334] px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10 sm:right-8 sm:top-[-8rem] sm:h-[30rem] sm:w-[30rem]" />
          <div className="pointer-events-none absolute -right-4 top-12 h-48 w-48 rounded-full bg-[#d5a35b]/20 blur-3xl sm:right-28 sm:top-20 sm:h-64 sm:w-64" />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-2xl">
              <p className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#e2bd82]">
                <span className="h-px w-8 bg-[#e2bd82]" />
                Meet the people behind the ideas
              </p>
              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                The exhibitor <span className="font-serif font-normal italic text-[#e2bd82]">directory.</span>
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
                Get to know the teams, makers, and brands bringing the exhibition floor to life.
              </p>
            </div>
            <div className="flex items-center gap-4 border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <p className="text-4xl font-semibold tracking-tight">{String(exhibitors.length).padStart(2, '0')}</p>
              <div>
                <p className="text-sm font-semibold text-white">Approved exhibitors</p>
                <p className="mt-1 text-xs text-slate-300">{search ? 'matching your search' : `in ${categories.length - 1} categories`}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Search + filters */}
        <section aria-label="Find an exhibitor" className="mb-8 rounded-2xl border border-[#e6e5e0] bg-white p-4 shadow-[0_8px_30px_rgba(25,35,52,0.04)] sm:p-5">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#192334]">Who would you like to meet?</p>
                <p className="mt-1 text-xs text-[#5f656b]">Search a company, category, or product</p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:flex-row md:max-w-xl">
                <div className="relative w-full">
                  <label htmlFor="exhibitor-search" className="sr-only">Search exhibitors</label>
                  <svg className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5f656b]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
                    <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  <input
                    id="exhibitor-search"
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Try “solar” or “Food”"
                    className="w-full rounded-xl border border-[#e7e7e3] bg-[#fafaf8] py-3 pl-11 pr-11 text-sm text-[#192334] outline-none transition placeholder:text-[#7b8085] focus:border-[#a78a58] focus:ring-2 focus:ring-[#d5a35b]/20"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch('')} aria-label="Clear search"
                      className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-lg leading-none text-[#5f656b] hover:bg-[#ecece8] hover:text-[#192334]">
                      ×
                    </button>
                  )}
                </div>
                {expoOptions.length > 0 && (
                  <select value={expoId} onChange={(e) => setExpoId(e.target.value)} aria-label="Filter by expo"
                    className="rounded-xl border border-[#e7e7e3] bg-[#fafaf8] px-3 py-3 text-sm text-[#192334] outline-none focus:border-[#a78a58] sm:w-56">
                    <option value="all">All expos</option>
                    {expoOptions.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                  </select>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Filter by category">
              {categories.map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                  className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                    category === c ? 'bg-[#5145CD] text-white' : 'bg-[#f3f3f0] text-[#525b65] hover:bg-[#e9e9e4] hover:text-[#192334]'
                  }`}>
                  {c} ({c === 'All' ? exhibitors.length : exhibitors.filter((e) => e.companyCategory === c).length})
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-[#192334]">On the show floor</h2>
          <p className="text-xs text-[#5f656b]">{shown.length} {shown.length === 1 ? 'exhibitor' : 'exhibitors'}</p>
        </div>

        {status === 'loading' ? (
          <p className="py-16 text-center text-sm text-[#5f656b]">Loading exhibitors…</p>
        ) : status === 'error' ? (
          <p className="py-16 text-center text-sm text-red-800">Could not load exhibitors. Please try again later.</p>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d8d8d1] bg-white px-6 py-16 text-center">
            <p className="font-medium text-[#192334]">No exhibitors found</p>
            <p className="mt-2 text-sm text-[#5f656b]">Try another search or a different category.</p>
            <button type="button" onClick={clearFilters}
              className="mt-5 rounded-full border border-[#d8d8d1] px-4 py-2 text-xs font-semibold text-[#192334] hover:bg-[#f3f3f0]">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((e) => (
              <article key={e._id} className="flex h-full flex-col justify-between rounded-2xl border border-[#e6e5e0] bg-white p-6 transition hover:-translate-y-1 hover:border-[#5145CD]/40 hover:shadow-md">
                <div>
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <Logo exhibitor={e} />
                    {e.booths[0] ? (
                      <Link to={boothLink(e.booths[0])} className="rounded-xl bg-[#192334] px-3 py-2 text-right hover:bg-[#24324a]"
                        aria-label={`Booth ${e.booths[0].boothNumber} at ${e.booths[0].expo.title}`}>
                        <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-slate-300">Booth</p>
                        <p className="mt-0.5 text-sm font-semibold tracking-wide text-[#e2bd82]">{e.booths[0].boothNumber}</p>
                      </Link>
                    ) : (
                      <span className="rounded-xl bg-[#f3f3f0] px-3 py-2 text-[11px] font-medium text-[#525b65]">No booth yet</span>
                    )}
                  </div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4338b8]">{e.companyCategory || 'Exhibitor'}</p>
                  <h3 className="text-xl font-semibold tracking-tight text-[#192334]">{companyOf(e)}</h3>
                  {e.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#5f656b]">{e.description}</p>}
                  {e.products?.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Products">
                      {e.products.slice(0, 3).map((p) => (
                        <li key={p} className="rounded-full bg-[#f3f0e9] px-2.5 py-0.5 text-[11px] font-medium text-[#7a5f35]">{p}</li>
                      ))}
                      {e.products.length > 3 && <li className="px-1 text-[11px] text-[#5f656b]">+{e.products.length - 3} more</li>}
                    </ul>
                  )}
                  {e.booths.length > 0 && (
                    <ul className="mt-4 space-y-1 border-t border-[#efefeb] pt-3 text-xs">
                      {e.booths.map((b) => (
                        <li key={b._id}>
                          <Link to={boothLink(b)} className="text-[#4338b8] hover:underline">
                            📍 Booth {b.boothNumber}{b.floorSection && ` · ${b.floorSection}`} — {b.expo.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-5 flex gap-2">
                  <button type="button" onClick={() => setProfile(e)}
                    className="flex-1 rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-xs font-semibold text-[#192334] hover:border-[#192334]">
                    View profile
                  </button>
                  {canMessage(e) && (
                    <button type="button" onClick={() => openMessage(e)}
                      className="flex-1 rounded-xl bg-[#192334] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2b3d55]">
                      Message
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />

      {/* Profile */}
      {profile && (
        <Modal title={companyOf(profile)} onClose={() => setProfile(null)} wide>
          <div className="space-y-5 text-sm text-[#192334]">
            <div className="flex items-center gap-4">
              <Logo exhibitor={profile} size="h-16 w-16" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4338b8]">{profile.companyCategory}</p>
                <p className="text-lg font-semibold">{companyOf(profile)}</p>
                <p className="text-xs text-[#5f656b]">Contact: {profile.name}</p>
              </div>
            </div>
            {profile.description && <p className="leading-6 text-[#525b65]">{profile.description}</p>}
            <dl className="grid grid-cols-1 gap-2 rounded-xl bg-[#fafaf8] p-4 text-xs sm:grid-cols-2">
              <div><dt className="font-semibold">Email</dt><dd><a href={`mailto:${profile.email}`} className="text-[#4338b8] hover:underline">{profile.email}</a></dd></div>
              {profile.phone && <div><dt className="font-semibold">Phone</dt><dd>{profile.phone}</dd></div>}
              {profile.website && (
                <div className="sm:col-span-2"><dt className="font-semibold">Website</dt>
                  <dd><a href={profile.website} target="_blank" rel="noreferrer" className="break-all text-[#4338b8] hover:underline">{profile.website}</a></dd>
                </div>
              )}
            </dl>
            {profile.products?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a5f35]">Products</p>
                <ul className="flex flex-wrap gap-1.5">
                  {profile.products.map((p) => <li key={p} className="rounded-full bg-[#f3f0e9] px-3 py-1 text-xs text-[#7a5f35]">{p}</li>)}
                </ul>
              </div>
            )}
            {profile.documents?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a5f35]">Brochures & documents</p>
                <ul className="space-y-1 text-xs">
                  {profile.documents.map((d) => (
                    <li key={d.url}><a href={d.url} target="_blank" rel="noreferrer" className="text-[#4338b8] hover:underline">📄 {d.name}</a></li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a5f35]">Where to find them</p>
              {profile.booths.length === 0 ? (
                <p className="text-xs text-[#5f656b]">No booth booked yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {profile.booths.map((b) => (
                    <li key={b._id}><Link to={boothLink(b)} className="text-[#4338b8] hover:underline">📍 Booth {b.boothNumber}{b.floorSection && ` · ${b.floorSection}`} — {b.expo.title}</Link></li>
                  ))}
                </ul>
              )}
            </div>
            {canMessage(profile) && (
              <button type="button" onClick={() => { const p = profile; setProfile(null); openMessage(p); }}
                className="w-full rounded-xl bg-[#192334] py-3 text-sm font-semibold text-white hover:bg-[#2b3d55]">
                Message {companyOf(profile)}
              </button>
            )}
          </div>
        </Modal>
      )}

      {/* Send a message */}
      {messageTo && (
        <Modal title={`Message ${companyOf(messageTo)}`} onClose={() => setMessageTo(null)}>
          {sendState === 'sent' ? (
            <div className="space-y-4 text-sm text-[#192334]">
              <p>✓ Your message was sent. Replies will show up in your messages.</p>
              <button type="button" onClick={() => setMessageTo(null)}
                className="rounded-xl bg-[#192334] px-5 py-2.5 text-sm font-semibold text-[#e2bd82]">Close</button>
            </div>
          ) : (
            <form onSubmit={sendMessage} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#192334]">Your message</span>
                <textarea rows={4} maxLength={2000} value={messageText} onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Hi! I'd like to know more about…"
                  className="w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] outline-none focus:border-[#192334] focus:bg-white" />
              </label>
              {sendState && sendState !== 'sending' && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">{sendState}</p>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setMessageTo(null)}
                  className="rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-sm font-semibold text-[#192334]">Cancel</button>
                <button type="submit" disabled={sendState === 'sending' || !messageText.trim()}
                  className="rounded-xl bg-[#192334] px-5 py-2.5 text-sm font-semibold text-[#e2bd82] disabled:opacity-60">
                  {sendState === 'sending' ? 'Sending…' : 'Send'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
};

export default Exhibitors;
