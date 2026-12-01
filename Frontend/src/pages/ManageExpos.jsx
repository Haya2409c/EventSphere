import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDateRange, todayISO } from '../utils/dates';
import Modal from '../components/Modal';

const emptyExpo = { title: '', description: '', theme: '', location: '', startDate: '', endDate: '' };
const emptyBooth = { boothNumber: '', floorSection: '', size: '10x10 ft' };

const statusStyles = {
  Upcoming: 'bg-[#5145CD]/10 text-[#4338b8] border-[#5145CD]/30',
  Live: 'bg-[#edf3ed] text-[#2f573b] border-[#b7d4bf]',
  Past: 'bg-slate-100 text-slate-700 border-slate-300',
};
const boothStatusStyles = {
  available: 'bg-[#5145CD]/10 text-[#4338b8]',
  pending: 'bg-amber-50 text-amber-800',
  booked: 'bg-slate-100 text-slate-700',
};

const inputClass =
  'w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none focus:border-[#192334] focus:bg-white';

const errorMessage = (err, fallback) => err.response?.data?.message || fallback;

// Expo status from its dates
const expoStatus = (expo, today) => {
  if (expo.startDate > today) return 'Upcoming';
  if ((expo.endDate || expo.startDate) < today) return 'Past';
  return 'Live';
};

const Field = ({ label, children }) => (
  <label className="block space-y-1.5">
    <span className="text-xs font-semibold text-[#192334]">{label}</span>
    {children}
  </label>
);

// Booth list + add/edit/delete for one expo
const BoothManager = ({ expo }) => {
  const [booths, setBooths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyBooth);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get(`/booths/expo/${expo._id}`)
      .then(({ data }) => setBooths(data))
      .catch(() => setError('Could not load booths.'))
      .finally(() => setLoading(false));
  }, [expo._id]);

  const resetForm = () => {
    setForm(emptyBooth);
    setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.boothNumber.trim()) {
      setError('Booth number is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        const { data } = await api.put(`/booths/${editingId}`, form);
        // keep the populated exhibitor from the list
        setBooths((list) => list.map((b) => (b._id === editingId ? { ...data, exhibitor: b.exhibitor } : b)));
      } else {
        const { data } = await api.post('/booths', { ...form, expo: expo._id });
        setBooths((list) => [...list, data]);
      }
      resetForm();
    } catch (err) {
      setError(errorMessage(err, 'Could not save the booth.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await api.delete(`/booths/${id}`);
      setBooths((list) => list.filter((b) => b._id !== id));
      if (editingId === id) resetForm();
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the booth.'));
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const startEdit = (booth) => {
    setEditingId(booth._id);
    setForm({ boothNumber: booth.boothNumber, floorSection: booth.floorSection, size: booth.size });
    setError('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSave} className="rounded-xl border border-[#e6e5e0] bg-[#fafaf8] p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a5f35]">
          {editingId ? `Edit booth ${booths.find((b) => b._id === editingId)?.boothNumber}` : 'Add a booth'}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.4fr_1fr_auto] sm:items-end">
          <Field label="Booth number *">
            <input className={inputClass} value={form.boothNumber} placeholder="A1"
              onChange={(e) => setForm({ ...form, boothNumber: e.target.value })} />
          </Field>
          <Field label="Floor section">
            <input className={inputClass} value={form.floorSection} placeholder="Hall A"
              onChange={(e) => setForm({ ...form, floorSection: e.target.value })} />
          </Field>
          <Field label="Size">
            <input className={inputClass} value={form.size} placeholder="10x10 ft"
              onChange={(e) => setForm({ ...form, size: e.target.value })} />
          </Field>
          <div className="flex gap-2">
            <button type="submit" disabled={saving}
              className="rounded-xl bg-[#192334] px-4 py-2.5 text-xs font-semibold text-[#e2bd82] hover:bg-[#24324a] disabled:opacity-60">
              {editingId ? 'Save' : '+ Add'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm}
                className="rounded-xl border border-[#e6e5e0] bg-white px-3 py-2.5 text-xs font-semibold text-[#192334]">
                Cancel
              </button>
            )}
          </div>
        </div>
      </form>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">{error}</p>}

      {loading ? (
        <p className="text-sm text-[#525b65]">Loading booths…</p>
      ) : booths.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#c9bea9] px-4 py-8 text-center text-sm text-[#525b65]">
          No booths yet. Add the first one above.
        </p>
      ) : (
        <ul className="divide-y divide-[#efefeb] rounded-xl border border-[#e6e5e0]">
          {booths.map((booth) => (
            <li key={booth._id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#192334]">
                  {booth.boothNumber}
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${boothStatusStyles[booth.status]}`}>
                    {booth.status}
                  </span>
                </p>
                <p className="text-xs text-[#525b65]">
                  {booth.floorSection} · {booth.size}
                  {booth.exhibitor && <> · {booth.exhibitor.companyName || booth.exhibitor.name}</>}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {confirmDeleteId === booth._id ? (
                  <>
                    <button type="button" onClick={() => handleDelete(booth._id)}
                      className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800">
                      Yes, delete
                    </button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-[#e6e5e0] px-3 py-1.5 text-xs font-semibold text-[#192334]">
                      Keep
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => startEdit(booth)}
                      className="rounded-lg border border-[#e6e5e0] px-3 py-1.5 text-xs font-semibold text-[#192334] hover:border-[#192334]">
                      Edit
                    </button>
                    <button type="button" onClick={() => setConfirmDeleteId(booth._id)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50">
                      Delete
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-[#525b65]">
        Approving booth requests and assigning exhibitors is on the <Link to="/admin/exhibitors" className="font-semibold text-[#5145CD] hover:underline">Exhibitor Approvals</Link> page.
      </p>
    </div>
  );
};

const ManageExpos = () => {
  const [expos, setExpos] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyExpo);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [boothExpo, setBoothExpo] = useState(null);
  const [toast, setToast] = useState('');

  const today = todayISO();

  useEffect(() => {
    api.get('/expos')
      .then(({ data }) => {
        setExpos(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const openCreate = () => {
    setForm(emptyExpo);
    setEditingId(null);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (expo) => {
    setForm({
      title: expo.title, description: expo.description, theme: expo.theme,
      location: expo.location, startDate: expo.startDate, endDate: expo.endDate,
    });
    setEditingId(expo._id);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const missing = Object.keys(emptyExpo).filter((key) => !String(form[key]).trim());
    if (missing.length) {
      setFormError('Please fill in all fields.');
      return;
    }
    if (form.endDate < form.startDate) {
      setFormError('End date cannot be before start date.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editingId) {
        const { data } = await api.put(`/expos/${editingId}`, form);
        setExpos((list) => list.map((x) => (x._id === editingId
          ? { ...x, ...data, attendeeCount: x.attendeeCount, createdBy: x.createdBy }
          : x)));
        showToast('Expo updated');
      } else {
        const { data } = await api.post('/expos', form);
        setExpos((list) => [...list, { ...data, attendeeCount: 0 }]);
        showToast('Expo created');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(errorMessage(err, 'Could not save the expo.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      const { data } = await api.delete(`/expos/${deleteTarget._id}`);
      setExpos((list) => list.filter((x) => x._id !== deleteTarget._id));
      showToast(`Expo deleted (with ${data.deletedBooths} booths, ${data.deletedSessions} sessions)`);
    } catch (err) {
      showToast(errorMessage(err, 'Could not delete the expo.'));
    } finally {
      setDeleteTarget(null);
    }
  };

  const sorted = [...expos].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const q = search.trim().toLowerCase();
  const filtered = sorted.filter((x) => `${x.title} ${x.location} ${x.theme}`.toLowerCase().includes(q));

  const stats = [
    { label: 'Total Expos', value: expos.length, note: 'All expos in the system' },
    { label: 'Upcoming', value: expos.filter((x) => expoStatus(x, today) === 'Upcoming').length, note: 'Not started yet' },
    { label: 'Live Now', value: expos.filter((x) => expoStatus(x, today) === 'Live').length, note: 'Running today' },
    { label: 'Registrations', value: expos.reduce((sum, x) => sum + (x.attendeeCount || 0), 0), note: 'Attendee passes, all expos' },
  ];

  return (
    <div className="space-y-6 pb-12 w-full min-w-0">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 rounded-xl border border-[#e2bd82]/30 bg-[#192334] px-5 py-3 text-xs font-semibold text-[#e2bd82] shadow-xl">
          ✓ {toast}
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl bg-[#192334] px-6 py-5 text-white shadow-[0_12px_28px_rgba(25,35,52,0.12)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-[#e2bd82]/35 bg-[#e2bd82]/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e2bd82]">
            Organizer Control Center
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
            Manage <span className="font-serif italic text-[#e2bd82]">Expos</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">Create, edit and delete expos, and set up the booths on each floor plan.</p>
        </div>
        <button type="button" onClick={openCreate}
          className="shrink-0 rounded-xl bg-[#e2bd82] px-5 py-3 text-sm font-bold text-[#192334] shadow-md transition hover:bg-[#edd09f]">
          + Create Expo
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-[#192334] p-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#e2bd82]">{s.value}</p>
            <p className="mt-1 text-xs text-slate-300">{s.note}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-[#e6e5e0] bg-white p-4">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by expo name, theme or venue..." aria-label="Search expos" className={inputClass} />
      </div>

      {/* List */}
      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading expos…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load expos. Please refresh the page.</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c9bea9] bg-white py-14 px-6 text-center">
          <p className="text-base font-semibold text-[#192334]">{expos.length ? 'No expos match your search' : 'No expos yet'}</p>
          <button type="button" onClick={openCreate} className="mt-4 rounded-xl bg-[#192334] px-4 py-2 text-xs font-semibold text-[#e2bd82]">
            + Create Expo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((expo) => {
            const st = expoStatus(expo, today);
            return (
              <article key={expo._id} className="flex flex-col justify-between rounded-2xl border border-[#e6e5e0] bg-white p-5 transition hover:border-[#192334]/25">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7a5f35]">{expo.theme}</p>
                    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyles[st]}`}>{st}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-[#192334]">{expo.title}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-[#525b65]">{expo.description}</p>
                  <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-[#e6e5e0] bg-[#fafaf8] p-3 text-xs text-[#525b65] sm:grid-cols-3">
                    <span>📅 {formatDateRange(expo.startDate, expo.endDate)}</span>
                    <span>📍 {expo.location}</span>
                    <span>👥 {expo.attendeeCount || 0} registered</span>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => openEdit(expo)}
                    className="rounded-xl bg-[#192334] px-4 py-2 text-xs font-semibold text-[#e2bd82] hover:bg-[#24324a]">Edit</button>
                  <button type="button" onClick={() => setBoothExpo(expo)}
                    className="rounded-xl border border-[#dfd5c3] bg-[#f3f0e9] px-4 py-2 text-xs font-semibold text-[#7a5f35] hover:bg-[#e2bd82]/30">Booths</button>
                  <Link to={`/expos/${expo._id}`}
                    className="rounded-xl border border-[#e6e5e0] px-4 py-2 text-xs font-semibold text-[#192334] hover:border-[#192334]">View page</Link>
                  <button type="button" onClick={() => setDeleteTarget(expo)}
                    className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-50">Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / edit form */}
      {formOpen && (
        <Modal title={editingId ? 'Edit expo' : 'Create expo'} onClose={() => setFormOpen(false)}>
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Title *">
              <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Description *">
              <textarea rows={3} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Theme *">
                <input className={inputClass} value={form.theme} placeholder="Technology" onChange={(e) => setForm({ ...form, theme: e.target.value })} />
              </Field>
              <Field label="Venue / location *">
                <input className={inputClass} value={form.location} placeholder="Expo Centre, Karachi" onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </Field>
              <Field label="Start date *">
                <input type="date" className={inputClass} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </Field>
              <Field label="End date *">
                <input type="date" className={inputClass} value={form.endDate} min={form.startDate || undefined} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </Field>
            </div>
            {formError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormOpen(false)}
                className="rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-sm font-semibold text-[#192334]">Cancel</button>
              <button type="submit" disabled={saving}
                className="rounded-xl bg-[#192334] px-5 py-2.5 text-sm font-semibold text-[#e2bd82] hover:bg-[#24324a] disabled:opacity-60">
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create expo'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <Modal title="Delete expo?" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm text-[#192334]">
            <strong>{deleteTarget.title}</strong> will be deleted, together with <strong>all its booths, sessions and feedback</strong>. This cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-sm font-semibold text-[#192334]">Keep it</button>
            <button type="button" onClick={handleDelete}
              className="rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800">Yes, delete</button>
          </div>
        </Modal>
      )}

      {/* Booths of one expo */}
      {boothExpo && (
        <Modal title={`Booths — ${boothExpo.title}`} onClose={() => setBoothExpo(null)} wide>
          <BoothManager expo={boothExpo} />
        </Modal>
      )}
    </div>
  );
};

export default ManageExpos;
