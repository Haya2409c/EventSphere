import React, { useEffect, useState } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import api from '../api/axios';

const MAX_SIZE = 2 * 1024 * 1024; // same 2 MB limit as the server
const IMAGE_TYPES = 'image/png,image/jpeg,image/webp';
const TEXT_FIELDS = ['companyName', 'companyCategory', 'description', 'phone', 'website'];

const inputClass =
  'w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none transition duration-200 focus:border-[#192334] focus:bg-white focus:ring-[3px] focus:ring-[#192334]/10';

const errorText = (err, fallback) => err.response?.data?.message || fallback;

// Small status line under a section: saving / saved / error
const Status = ({ state }) => {
  if (!state) return null;
  const ok = state.type === 'ok';
  return (
    <p role="status" className={`text-xs font-semibold ${ok ? 'text-[#2f573b]' : state.type === 'busy' ? 'text-[#525b65]' : 'text-red-800'}`}>
      {ok && '✓ '}{state.text}
    </p>
  );
};

const SectionTitle = ({ children }) => (
  <div className="border-b border-[#efefeb] pb-2">
    <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#7a5f35]">{children}</h3>
  </div>
);

const CompanyProfile = () => {
  const [profile, setProfile] = useState(null); // last saved copy from the server
  const [form, setForm] = useState(null); // text fields being edited
  const [loadError, setLoadError] = useState('');

  const [formState, setFormState] = useState(null);
  const [logoState, setLogoState] = useState(null);
  const [docState, setDocState] = useState(null);
  const [productState, setProductState] = useState(null);
  const [newProduct, setNewProduct] = useState('');

  useEffect(() => {
    // ignore = this request is old (page left, or React ran the effect again),
    // so it must not overwrite what the user is already typing
    let ignore = false;
    api.get('/auth/me')
      .then(({ data }) => {
        if (ignore) return;
        setProfile(data);
        setForm(Object.fromEntries(TEXT_FIELDS.map((f) => [f, data[f] || ''])));
      })
      .catch(() => !ignore && setLoadError('Could not load your profile. Please refresh the page.'));
    return () => { ignore = true; };
  }, []);

  if (loadError) return <p className="py-20 text-center text-sm text-red-800">{loadError}</p>;
  if (!profile) return <p className="py-20 text-center text-sm text-[#525b65]">Loading profile…</p>;

  // Save some fields right away (logo, documents, products). Text being edited is not touched.
  const saveFields = async (fields, setState, okText) => {
    setState({ type: 'busy', text: 'Saving…' });
    try {
      const { data } = await api.put('/users/profile', fields);
      setProfile(data);
      setState({ type: 'ok', text: okText });
      return true;
    } catch (err) {
      setState({ type: 'error', text: errorText(err, 'Could not save. Please try again.') });
      return false;
    }
  };

  // Send one file to POST /upload, get back its link
  const uploadFile = async (file, setState) => {
    if (file.size > MAX_SIZE) {
      setState({ type: 'error', text: 'File is too big (max 2 MB).' });
      return null;
    }
    setState({ type: 'busy', text: 'Uploading…' });
    try {
      const body = new FormData();
      body.append('file', file);
      const { data } = await api.post('/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      return data;
    } catch (err) {
      setState({ type: 'error', text: errorText(err, 'Upload failed. Please try again.') });
      return null;
    }
  };

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be picked again
    if (!file) return;
    const uploaded = await uploadFile(file, setLogoState);
    if (!uploaded) return;
    if (uploaded.type !== 'image') {
      setLogoState({ type: 'error', text: 'The logo must be an image (JPG, PNG or WEBP).' });
      return;
    }
    saveFields({ logoUrl: uploaded.url }, setLogoState, 'Logo saved');
  };

  const handleDocument = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (profile.documents.length >= 10) {
      setDocState({ type: 'error', text: 'You can add up to 10 documents.' });
      return;
    }
    const uploaded = await uploadFile(file, setDocState);
    if (!uploaded) return;
    const name = uploaded.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Document';
    saveFields({ documents: [...profile.documents, { name, url: uploaded.url }] }, setDocState, 'Document added');
  };

  const removeDocument = (url) =>
    saveFields({ documents: profile.documents.filter((d) => d.url !== url) }, setDocState, 'Document removed');

  const addProduct = async (e) => {
    e.preventDefault();
    const name = newProduct.trim();
    if (!name) return;
    if (profile.products.some((p) => p.toLowerCase() === name.toLowerCase())) {
      setProductState({ type: 'error', text: 'This product is already in your list.' });
      return;
    }
    if (await saveFields({ products: [...profile.products, name] }, setProductState, 'Product added')) {
      setNewProduct('');
    }
  };

  const removeProduct = (name) =>
    saveFields({ products: profile.products.filter((p) => p !== name) }, setProductState, 'Product removed');

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      setFormState({ type: 'error', text: 'Company name is required.' });
      return;
    }
    const trimmed = Object.fromEntries(TEXT_FIELDS.map((f) => [f, form[f].trim()]));
    if (await saveFields(trimmed, setFormState, 'Profile saved — visitors see it in the exhibitor directory')) {
      setForm(trimmed);
    }
  };

  const setField = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    setFormState(null);
  };

  const unsaved = TEXT_FIELDS.some((f) => form[f] !== (profile[f] || ''));
  const initial = (form.companyName.trim() || profile.name || '?').charAt(0).toUpperCase();

  const checklist = [
    { label: 'Company name & overview', done: Boolean(profile.companyName && profile.description) },
    { label: 'Logo', done: Boolean(profile.logoUrl) },
    { label: 'Website or phone', done: Boolean(profile.website || profile.phone) },
    { label: 'At least 1 product', done: profile.products.length > 0 },
  ];
  const completionPercent = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);
  const remaining = checklist.filter((c) => !c.done);

  return (
    <div className="space-y-6 pb-12">
      {/* Header + profile checklist */}
      <ScrollReveal y={20}>
        <div className="grid w-full grid-cols-1 items-start gap-6 rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
          <div className="min-w-0">
            <span className="inline-block rounded-full border border-[#B45309]/30 bg-white px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
              Exhibitor Identity
            </span>
            <h2 className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              Company <span className="font-serif italic text-[#B45309]">Profile</span>
            </h2>
            <p className="mt-1.5 text-xs text-[#475569] sm:text-sm">
              What attendees see about you in the exhibitor directory.
            </p>
          </div>

          <div className="w-full self-stretch rounded-xl border border-[#C7D2FE] bg-white p-4 lg:w-[320px] lg:self-auto">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold">
              <span className="text-[#334155]">Profile complete</span>
              <span className="shrink-0 text-[#B45309]">{completionPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E0E7FF]" role="progressbar"
              aria-valuenow={completionPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile complete">
              <div style={{ width: `${completionPercent}%` }} className="h-full rounded-full bg-[#4F46E5] transition-all duration-300" />
            </div>
            {remaining.length === 0 ? (
              <p className="mt-3 text-xs font-medium leading-5 text-[#B45309]">All done — your profile is ready for attendees.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {remaining.map((c) => (
                  <span key={c.label} className="rounded-md bg-[#EEF2FF] px-2 py-1 text-[11px] leading-4 text-[#334155]">+ {c.label}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Logo */}
          <section className="space-y-4 rounded-2xl border border-[#e6e5e0] bg-white p-6 shadow-[0_8px_28px_rgba(25,35,52,0.05)]">
            <SectionTitle>01 • Logo</SectionTitle>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#e6e5e0] bg-[#fafaf8]">
                {profile.logoUrl ? (
                  <img src={profile.logoUrl} alt="Your company logo" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-3xl font-bold text-[#192334]" aria-label="No logo yet">{initial}</span>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className={`relative cursor-pointer rounded-xl bg-[#192334] px-4 py-2.5 text-xs font-semibold text-[#e2bd82] transition hover:bg-[#24324a] focus-within:ring-[3px] focus-within:ring-[#192334]/25 ${logoState?.type === 'busy' ? 'pointer-events-none opacity-60' : ''}`}>
                    {profile.logoUrl ? 'Change logo' : 'Upload logo'}
                    <input type="file" accept={IMAGE_TYPES} onChange={handleLogo} className="sr-only" />
                  </label>
                  {profile.logoUrl && (
                    <button type="button" onClick={() => saveFields({ logoUrl: '' }, setLogoState, 'Logo removed')}
                      className="rounded-xl border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-50">
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#525b65]">Square image works best • JPG, PNG or WEBP • max 2 MB</p>
                <Status state={logoState} />
              </div>
            </div>
          </section>

          {/* Text details */}
          <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-[#e6e5e0] bg-white p-6 shadow-[0_8px_28px_rgba(25,35,52,0.05)]">
            <SectionTitle>02 • Company details</SectionTitle>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="companyName" className="mb-1.5 block text-xs font-semibold text-[#192334]">Company name *</label>
                <input id="companyName" type="text" maxLength={100} value={form.companyName} onChange={setField('companyName')} className={inputClass} />
              </div>
              <div>
                <label htmlFor="companyCategory" className="mb-1.5 block text-xs font-semibold text-[#192334]">Category</label>
                <input id="companyCategory" type="text" maxLength={100} placeholder="e.g. Solar energy" value={form.companyCategory} onChange={setField('companyCategory')} className={inputClass} />
              </div>
            </div>
            <div>
              <label htmlFor="description" className="mb-1.5 block text-xs font-semibold text-[#192334]">About the company</label>
              <textarea id="description" rows={4} maxLength={2000} placeholder="What you do and what visitors will find at your booth"
                value={form.description} onChange={setField('description')} className={inputClass} />
              <p className="mt-1 text-right text-[11px] text-[#525b65]">{form.description.length}/2000</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#192334]">Email</label>
                <input id="email" type="email" value={profile.email} readOnly aria-describedby="email-help"
                  className={`${inputClass} cursor-not-allowed text-[#525b65]`} />
                <p id="email-help" className="mt-1 text-[11px] text-[#525b65]">Your login email</p>
              </div>
              <div>
                <label htmlFor="phone" className="mb-1.5 block text-xs font-semibold text-[#192334]">Phone</label>
                <input id="phone" type="tel" maxLength={20} placeholder="+92 300 1234567" value={form.phone} onChange={setField('phone')} className={inputClass} />
              </div>
              <div>
                <label htmlFor="website" className="mb-1.5 block text-xs font-semibold text-[#192334]">Website</label>
                <input id="website" type="url" placeholder="https://…" value={form.website} onChange={setField('website')} className={inputClass} />
              </div>
            </div>
            <div className="flex flex-col-reverse items-start gap-3 border-t border-[#efefeb] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Status state={formState || (unsaved ? { type: 'busy', text: 'You have unsaved changes' } : null)} />
              <button type="submit" disabled={formState?.type === 'busy' || !unsaved}
                className="rounded-xl bg-[#192334] px-6 py-2.5 text-xs font-semibold text-[#e2bd82] transition hover:bg-[#24324a] focus:outline-none focus:ring-[3px] focus:ring-[#192334]/20 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto">
                {formState?.type === 'busy' ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>

          {/* Products */}
          <section className="space-y-4 rounded-2xl border border-[#e6e5e0] bg-white p-6 shadow-[0_8px_28px_rgba(25,35,52,0.05)]">
            <SectionTitle>03 • Products ({profile.products.length}/30)</SectionTitle>
            <form onSubmit={addProduct} className="relative flex flex-col gap-2 sm:flex-row">
              <label htmlFor="newProduct" className="sr-only">Product name</label>
              <input id="newProduct" type="text" maxLength={100} placeholder="Product name, e.g. Solar panel 550W"
                value={newProduct} onChange={(e) => { setNewProduct(e.target.value); setProductState(null); }} className={inputClass} />
              <button type="submit" disabled={!newProduct.trim() || productState?.type === 'busy' || profile.products.length >= 30}
                className="shrink-0 rounded-xl bg-[#192334] px-5 py-2.5 text-xs font-semibold text-[#e2bd82] transition hover:bg-[#24324a] disabled:cursor-not-allowed disabled:opacity-50">
                + Add product
              </button>
            </form>
            <Status state={productState} />
            {profile.products.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#c9bea9] bg-[#fafaf8] px-4 py-6 text-center text-xs text-[#525b65]">
                No products yet. Add what you will show at your booth — visitors can search for them.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {profile.products.map((p) => (
                  <li key={p} className="flex items-center gap-1 rounded-full border border-[#e6e5e0] bg-[#fafaf8] py-1 pl-3.5 pr-1 text-sm text-[#192334]">
                    {p}
                    <button type="button" onClick={() => removeProduct(p)} aria-label={`Remove ${p}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#525b65] transition hover:bg-red-50 hover:text-red-700">
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Documents */}
          <section className="space-y-4 rounded-2xl border border-[#e6e5e0] bg-white p-6 shadow-[0_8px_28px_rgba(25,35,52,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efefeb] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#7a5f35]">04 • Documents ({profile.documents.length}/10)</h3>
              <label className={`relative cursor-pointer rounded-xl border border-[#192334] px-4 py-2 text-xs font-semibold text-[#192334] transition hover:bg-[#192334] hover:text-white focus-within:ring-[3px] focus-within:ring-[#192334]/25 ${docState?.type === 'busy' || profile.documents.length >= 10 ? 'pointer-events-none opacity-50' : ''}`}>
                + Upload document
                <input type="file" accept={`application/pdf,${IMAGE_TYPES}`} onChange={handleDocument} className="sr-only" />
              </label>
            </div>
            <p className="text-[11px] text-[#525b65]">Brochures, price lists, certificates • PDF or image • max 2 MB each</p>
            <Status state={docState} />
            {profile.documents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#c9bea9] bg-[#fafaf8] px-4 py-6 text-center text-xs text-[#525b65]">
                No documents yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#efefeb] rounded-xl border border-[#e6e5e0]">
                {profile.documents.map((d) => (
                  <li key={d.url} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <a href={d.url} target="_blank" rel="noopener noreferrer"
                      className="min-w-0 truncate text-sm font-medium text-[#4338b8] hover:underline">
                      📄 {d.name}
                    </a>
                    <button type="button" onClick={() => removeDocument(d.url)}
                      className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Live preview of the directory card (uses the text being typed) */}
        <aside className="lg:sticky lg:top-6 lg:col-span-4" aria-label="Directory card preview">
          <div className="space-y-4 rounded-2xl border border-[#e6e5e0] bg-[#f3f0e9]/80 p-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#7a5f35]">Directory card preview</span>
            <div className="space-y-4 rounded-2xl bg-[#192334] p-5 text-white shadow-md">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#e2bd82] text-base font-bold text-[#192334]">
                  {profile.logoUrl ? <img src={profile.logoUrl} alt="" className="h-full w-full bg-white object-contain" /> : initial}
                </div>
                <div className="min-w-0">
                  <h4 className="break-words text-base font-semibold leading-snug">{form.companyName || 'Your company name'}</h4>
                  {form.companyCategory && <p className="mt-0.5 text-xs text-[#e2bd82]">{form.companyCategory}</p>}
                </div>
              </div>
              <p className="whitespace-pre-line break-words text-xs leading-relaxed text-slate-300">
                {form.description || 'Your company description will show here.'}
              </p>
              {(form.website || form.phone) && (
                <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.06] p-3 text-[11px]">
                  {form.website && <p className="break-all text-[#e2bd82]">{form.website}</p>}
                  {form.phone && <p className="text-slate-200">{form.phone}</p>}
                </div>
              )}
              {profile.products.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {profile.products.slice(0, 6).map((p) => (
                    <span key={p} className="rounded-lg border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] font-medium">{p}</span>
                  ))}
                  {profile.products.length > 6 && <span className="px-1 py-1 text-[11px] text-slate-300">+{profile.products.length - 6} more</span>}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CompanyProfile;
