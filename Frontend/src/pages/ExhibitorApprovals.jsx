import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { formatDate } from '../utils/dates';

const inputClass =
  'w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] outline-none focus:border-[#192334] focus:bg-white';

const errorMessage = (err, fallback) => err.response?.data?.message || fallback;

// Exhibitor account state from the 2 DB flags
const accountState = (u) => (!u.isActive ? 'Rejected' : u.isApproved ? 'Approved' : 'Pending');

const stateStyles = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Approved: 'bg-[#edf3ed] text-[#2f573b] border-[#b7d4bf]',
  Rejected: 'bg-red-50 text-red-800 border-red-200',
};

const companyOf = (u) => u?.companyName || u?.name || 'Unknown company';

const ExhibitorApprovals = () => {
  const [exhibitors, setExhibitors] = useState([]);
  const [expos, setExpos] = useState([]);
  const [booths, setBooths] = useState([]); // booths of all expos, each with expoTitle
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [tab, setTab] = useState('exhibitors'); // exhibitors | requests | assign
  const [stateFilter, setStateFilter] = useState('Pending');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [assign, setAssign] = useState({ expoId: '', boothId: '', exhibitorId: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Load exhibitors + every expo's booths (fetch only, no state here)
  const fetchAll = async () => {
    const [users, expoRes] = await Promise.all([
      api.get('/users', { params: { role: 'exhibitor' } }),
      api.get('/expos'),
    ]);
    const boothLists = await Promise.all(
      expoRes.data.map((expo) =>
        api.get(`/booths/expo/${expo._id}`).then(({ data }) => data.map((b) => ({ ...b, expoTitle: expo.title })))
      )
    );
    return { users: users.data, expos: expoRes.data, booths: boothLists.flat() };
  };

  const applyData = (data) => {
    setExhibitors(data.users);
    setExpos([...data.expos].sort((a, b) => a.startDate.localeCompare(b.startDate)));
    setBooths(data.booths);
    setStatus('ready');
  };

  useEffect(() => {
    fetchAll().then(applyData).catch(() => setStatus('error'));
  }, []);

  // Run one admin action, show errors, then reload the data
  const run = async (id, action, successMsg) => {
    setBusyId(id);
    setError('');
    try {
      await action();
      applyData(await fetchAll());
      showToast(successMsg);
      return true;
    } catch (err) {
      setError(errorMessage(err, 'Something went wrong. Please try again.'));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const setAccount = (user, isApproved, isActive, msg) =>
    run(user._id, () => api.patch(`/users/${user._id}/status`, { isApproved, isActive }), msg);

  const decideBooth = (booth, newStatus) =>
    run(
      booth._id,
      () => api.patch(`/booths/${booth._id}/approve`, { status: newStatus }),
      newStatus === 'booked' ? `Booth ${booth.boothNumber} approved` : `Booth ${booth.boothNumber} request rejected`
    );

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assign.boothId || !assign.exhibitorId) {
      setError('Choose an expo, a free booth and an exhibitor.');
      return;
    }
    const booth = booths.find((b) => b._id === assign.boothId);
    const ok = await run(
      'assign',
      () => api.put(`/booths/${assign.boothId}`, { exhibitor: assign.exhibitorId }),
      `Booth ${booth?.boothNumber} assigned`
    );
    if (ok) setAssign({ ...assign, boothId: '', exhibitorId: '' });
  };

  const counts = { Pending: 0, Approved: 0, Rejected: 0 };
  exhibitors.forEach((u) => { counts[accountState(u)] += 1; });
  const shownExhibitors = exhibitors.filter((u) => stateFilter === 'All' || accountState(u) === stateFilter);
  const requests = booths.filter((b) => b.status === 'pending' && b.exhibitor);
  const freeBooths = booths.filter((b) => b.status === 'available' && b.expo === assign.expoId);
  const approvedExhibitors = exhibitors.filter((u) => accountState(u) === 'Approved');

  const tabs = [
    { key: 'exhibitors', label: `Exhibitors (${counts.Pending} pending)` },
    { key: 'requests', label: `Booth requests (${requests.length})` },
    { key: 'assign', label: 'Assign a booth' },
  ];

  const btn = 'rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-60';

  return (
    <div className="space-y-6 pb-12 w-full min-w-0">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 rounded-xl border border-[#e2bd82]/30 bg-[#192334] px-5 py-3 text-xs font-semibold text-[#e2bd82] shadow-xl">
          ✓ {toast}
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-5">
        <span className="inline-block rounded-full border border-[#B45309]/30 bg-white px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
          Operations
        </span>
        <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
          Exhibitor <span className="font-serif italic text-[#B45309]">Approvals</span>
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#475569]">
          Approve new exhibitors, answer booth requests, or give an exhibitor a booth directly.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#e6e5e0] bg-white p-1">
        {tabs.map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => { setTab(t.key); setError(''); }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${tab === t.key ? 'bg-[#192334] text-[#e2bd82]' : 'text-[#525b65] hover:text-[#192334]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load the data. Please refresh the page.</p>
      ) : tab === 'exhibitors' ? (
        /* EXHIBITOR ACCOUNTS */
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2" aria-label="Filter by status">
            {['Pending', 'Approved', 'Rejected', 'All'].map((s) => (
              <button key={s} type="button" aria-pressed={stateFilter === s} onClick={() => setStateFilter(s)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${stateFilter === s ? 'bg-[#5145CD] text-white' : 'bg-[#f3f3f0] text-[#525b65] hover:text-[#192334]'}`}>
                {s} ({s === 'All' ? exhibitors.length : counts[s]})
              </button>
            ))}
          </div>

          {shownExhibitors.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-6 py-12 text-center text-sm text-[#525b65]">
              No {stateFilter === 'All' ? '' : stateFilter.toLowerCase()} exhibitors.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {shownExhibitors.map((u) => {
                const state = accountState(u);
                const busy = busyId === u._id;
                return (
                  <li key={u._id} className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e6e5e0] bg-white p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {u.logoUrl ? (
                            <img src={u.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-[#e6e5e0] object-cover" />
                          ) : (
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f3f0e9] text-sm font-bold text-[#7a5f35]">
                              {companyOf(u).slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <h2 className="truncate text-base font-semibold text-[#192334]">{companyOf(u)}</h2>
                            <p className="text-xs text-[#525b65]">{u.companyCategory || 'No category'} · signed up {formatDate(u.createdAt?.slice(0, 10))}</p>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stateStyles[state]}`}>{state}</span>
                      </div>
                      {u.description && <p className="mt-3 line-clamp-3 text-sm text-[#525b65]">{u.description}</p>}
                      <dl className="mt-3 grid grid-cols-1 gap-1 rounded-xl bg-[#fafaf8] p-3 text-xs text-[#525b65] sm:grid-cols-2">
                        <div><dt className="inline font-semibold text-[#192334]">Contact: </dt><dd className="inline">{u.name}</dd></div>
                        <div className="truncate"><dt className="inline font-semibold text-[#192334]">Email: </dt><dd className="inline">{u.email}</dd></div>
                        {u.phone && <div><dt className="inline font-semibold text-[#192334]">Phone: </dt><dd className="inline">{u.phone}</dd></div>}
                        {u.website && (
                          <div className="truncate"><dt className="inline font-semibold text-[#192334]">Website: </dt>
                            <dd className="inline"><a href={u.website} target="_blank" rel="noreferrer" className="text-[#5145CD] hover:underline">{u.website}</a></dd>
                          </div>
                        )}
                      </dl>
                      {u.documents?.length > 0 && (
                        <p className="mt-2 text-xs text-[#525b65]">
                          Documents:{' '}
                          {u.documents.map((d, i) => (
                            <React.Fragment key={d.url}>
                              {i > 0 && ', '}
                              <a href={d.url} target="_blank" rel="noreferrer" className="font-semibold text-[#5145CD] hover:underline">{d.name}</a>
                            </React.Fragment>
                          ))}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {state !== 'Approved' && (
                        <button type="button" disabled={busy} onClick={() => setAccount(u, true, true, `${companyOf(u)} approved`)}
                          className={`${btn} bg-[#2f573b] text-white hover:bg-[#24452e]`}>✓ Approve</button>
                      )}
                      {state !== 'Rejected' && (
                        <button type="button" disabled={busy} onClick={() => setAccount(u, false, false, `${companyOf(u)} rejected`)}
                          className={`${btn} border border-red-200 text-red-800 hover:bg-red-50`}>✕ Reject</button>
                      )}
                      {state !== 'Pending' && (
                        <button type="button" disabled={busy} onClick={() => setAccount(u, false, true, `${companyOf(u)} moved back to pending`)}
                          className={`${btn} border border-[#e6e5e0] text-[#192334] hover:border-[#192334]`}>Move to pending</button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-[#525b65]">Rejected exhibitors cannot log in. “Move to pending” lets them log in again.</p>
        </section>
      ) : tab === 'requests' ? (
        /* BOOTH REQUESTS */
        requests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-6 py-12 text-center text-sm text-[#525b65]">
            No booth requests waiting.
          </p>
        ) : (
          <ul className="space-y-3">
            {requests.map((b) => (
              <li key={b._id} className="flex flex-col gap-4 rounded-2xl border border-[#e6e5e0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#7a5f35]">{b.expoTitle}</p>
                  <h2 className="mt-0.5 text-base font-semibold text-[#192334]">
                    Booth {b.boothNumber} <span className="font-normal text-[#525b65]">· {b.floorSection} · {b.size}</span>
                  </h2>
                  <p className="text-sm text-[#525b65]">
                    Requested by <strong className="text-[#192334]">{companyOf(b.exhibitor)}</strong>
                    {b.exhibitor.companyCategory && <> ({b.exhibitor.companyCategory})</>}
                  </p>
                  {b.productsShowcase && <p className="mt-1 text-xs text-[#525b65]">Will show: {b.productsShowcase}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" disabled={busyId === b._id} onClick={() => decideBooth(b, 'booked')}
                    className={`${btn} bg-[#2f573b] text-white hover:bg-[#24452e]`}>✓ Approve</button>
                  <button type="button" disabled={busyId === b._id} onClick={() => decideBooth(b, 'available')}
                    className={`${btn} border border-red-200 text-red-800 hover:bg-red-50`}>✕ Reject</button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        /* ASSIGN DIRECTLY */
        <form onSubmit={handleAssign} className="max-w-2xl space-y-4 rounded-2xl border border-[#e6e5e0] bg-white p-6">
          <p className="text-sm text-[#525b65]">Give a free booth straight to an approved exhibitor. It becomes <strong>booked</strong> right away.</p>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#192334]">1. Expo</span>
            <select className={inputClass} value={assign.expoId}
              onChange={(e) => setAssign({ expoId: e.target.value, boothId: '', exhibitorId: assign.exhibitorId })}>
              <option value="">Choose an expo…</option>
              {expos.map((x) => <option key={x._id} value={x._id}>{x.title}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#192334]">2. Free booth</span>
            <select className={inputClass} value={assign.boothId} disabled={!assign.expoId}
              onChange={(e) => setAssign({ ...assign, boothId: e.target.value })}>
              <option value="">{!assign.expoId ? 'Choose an expo first' : freeBooths.length ? 'Choose a booth…' : 'No free booths in this expo'}</option>
              {freeBooths.map((b) => <option key={b._id} value={b._id}>{b.boothNumber} · {b.floorSection} · {b.size}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#192334]">3. Approved exhibitor</span>
            <select className={inputClass} value={assign.exhibitorId}
              onChange={(e) => setAssign({ ...assign, exhibitorId: e.target.value })}>
              <option value="">{approvedExhibitors.length ? 'Choose an exhibitor…' : 'No approved exhibitors yet'}</option>
              {approvedExhibitors.map((u) => <option key={u._id} value={u._id}>{companyOf(u)}</option>)}
            </select>
          </label>
          <button type="submit" disabled={busyId === 'assign'}
            className="rounded-xl bg-[#192334] px-5 py-2.5 text-sm font-semibold text-[#e2bd82] hover:bg-[#24324a] disabled:opacity-60">
            Assign booth
          </button>
        </form>
      )}
    </div>
  );
};

export default ExhibitorApprovals;
