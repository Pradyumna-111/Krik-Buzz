'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, tokenStore } from '../../lib/api';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      const { token, user } = await api('/api/auth/signup', { method: 'POST', body: { name, email, password } });
      tokenStore.set(token);
      localStorage.setItem('kb_user', JSON.stringify(user));
      router.push('/');
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <main className="p-4 flex-1">
      <h1 className="text-2xl font-bold mb-6">Sign up</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className="w-full rounded bg-neutral-900 px-3 py-2" placeholder="name" value={name} onChange={e=>setName(e.target.value)} autoComplete="name" />
        <input className="w-full rounded bg-neutral-900 px-3 py-2" placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" />
        <input className="w-full rounded bg-neutral-900 px-3 py-2" type="password" placeholder="password (8+ chars)" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" />
        {err && <p role="alert" className="text-red-400 text-sm">{err}</p>}
        <button disabled={busy} className="w-full rounded bg-white text-black py-2 font-semibold disabled:opacity-50">
          {busy ? '…' : 'Create account'}
        </button>
      </form>
      <p className="text-sm text-neutral-400 mt-4">Already have one? <Link href="/login" className="underline">Log in</Link></p>
    </main>
  );
}
