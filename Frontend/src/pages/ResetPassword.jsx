import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';

const inputClass =
  'w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-4 py-3 text-base text-[#192334] outline-none transition focus:border-[#5145CD] focus:ring-2 focus:ring-[#5145CD]/20';

const ResetPassword = () => {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [apiError, setApiError] = useState('');

  // Same rules as the Register page (the server checks them too)
  const rules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
  };
  const isPasswordValid = rules.length && rules.uppercase && rules.number;
  const confirmError = touched && confirm !== password ? 'Passwords do not match.' : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!isPasswordValid || confirm !== password) return;

    setApiError('');
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      setDone(true);
    } catch (err) {
      setApiError(err.response?.data?.message || 'Could not change the password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const rule = (ok, label) => (
    <li className={`font-medium ${ok ? 'text-[#42664d]' : 'text-[#6b6f73]'}`}>
      {ok ? '✓' : '○'} {label}
    </li>
  );

  return (
    <div className="min-h-screen bg-[#f7f7f5] flex items-center justify-center px-4 pt-20">
      <div className="w-full max-w-md rounded-2xl border border-[#e6e5e0] bg-white p-8 shadow-[0_12px_36px_rgba(25,35,52,0.05)]">
        {done ? (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#edf3ed] text-lg text-[#42664d]">
              ✓
            </div>
            <h1 className="text-2xl font-semibold text-[#192334]">Password changed</h1>
            <p className="mt-2 text-sm text-[#687078]">You can now sign in with your new password.</p>
            <Link
              to="/login"
              className="mt-6 block w-full rounded-xl bg-[#192334] py-3 text-sm font-semibold text-white transition hover:bg-[#2b3d55]"
            >
              Go to Sign in
            </Link>
          </div>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a8058]">Account Recovery</p>
            <h1 className="mt-1 text-2xl font-semibold text-[#192334]">Choose a new password</h1>
            <p className="mt-2 text-sm text-[#687078]">This link works once and expires 30 minutes after it was sent.</p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="new-password" className="block text-xs font-semibold text-[#192334] mb-1.5">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoFocus
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Password rules">
                  {rule(rules.length, '8+ chars')}
                  {rule(rules.uppercase, '1 uppercase')}
                  {rule(rules.number, '1 number')}
                </ul>
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-xs font-semibold text-[#192334] mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  onBlur={() => setTouched(true)}
                  className={inputClass}
                />
                {confirmError && <p className="mt-1.5 text-xs text-red-600">{confirmError}</p>}
              </div>

              {apiError && (
                <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {apiError}
                  {/expired|invalid/i.test(apiError) && (
                    <Link to="/forgot-password" className="ml-1 font-semibold underline">
                      Get a new link
                    </Link>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#192334] py-3 text-sm font-semibold text-white transition hover:bg-[#2b3d55] disabled:opacity-70"
              >
                {loading ? 'Saving...' : 'Save new password →'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link to="/login" className="inline-flex min-h-11 items-center text-xs font-semibold text-[#687078] hover:text-[#192334]">
                ← Back to Sign in
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
