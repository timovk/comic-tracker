import { useRef, useState } from 'react';
import type { Progress } from '../state/merge';
import { store, useStore } from '../state/store';
import { sendSignInEmail, signOut, syncNow, useSync, verifyCode } from '../state/sync';
import { fmt, useTitle } from '../ui/hooks';
import { showToast } from '../ui/toast';

const SETUP_GUIDE = 'https://github.com/timovk/comic-tracker/blob/main/SETUP.md';

function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ text: (e as Error).message, err: true });
    } finally {
      setBusy(false);
    }
  };

  return stage === 'email' ? (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await sendSignInEmail(email.trim());
          setStage('code');
          setMsg({ text: 'Check your email. Tap the link, or type the 6-digit code below.' });
        });
      }}
    >
      <h3>Sign in to sync</h3>
      <p className="note">We'll email you a sign-in link and code. Only the account set up for this tracker can sign in.</p>
      <div className="form-row">
        <label className="sr-only" htmlFor="email">
          Email
        </label>
        <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <button className="btn primary" disabled={busy}>
          {busy ? 'Sending…' : 'Email me'}
        </button>
      </div>
      {msg && <div className={`msg${msg.err ? ' err' : ''}`}>{msg.text}</div>}
    </form>
  ) : (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => verifyCode(email.trim(), code.trim()));
      }}
    >
      <h3>Enter your code</h3>
      {msg && <div className={`msg${msg.err ? ' err' : ''}`}>{msg.text}</div>}
      <div className="form-row">
        <label className="sr-only" htmlFor="code">
          Sign-in code
        </label>
        <input id="code" className="input" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
        <button className="btn primary" disabled={busy}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
      </div>
      <button type="button" className="btn mini" style={{ justifySelf: 'start' }} onClick={() => setStage('email')}>
        Use a different email
      </button>
    </form>
  );
}

function Backup() {
  const progress = useStore((s) => s.progress);
  const fileRef = useRef<HTMLInputElement>(null);
  const read = Object.values(progress).filter((r) => r.read).length;

  const exportFile = () => {
    const blob = new Blob([JSON.stringify({ app: 'longbox', version: 1, exportedAt: new Date().toISOString(), progress }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `longbox-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as { app?: string; progress?: Progress };
      if (data.app !== 'longbox' || typeof data.progress !== 'object' || data.progress === null) throw new Error('Not a Longbox backup file');
      const clean: Progress = {};
      for (const [id, r] of Object.entries(data.progress)) {
        if (typeof r?.read === 'boolean' && typeof r.updatedAt === 'number') clean[id] = { read: r.read, readAt: typeof r.readAt === 'string' ? r.readAt : null, updatedAt: r.updatedAt };
      }
      const changed = store.mergeRemote(clean, 'remote');
      if (changed) {
        store.queueAll();
        void syncNow();
      }
      showToast({ kind: 'info', title: 'Backup restored', body: `${changed} issue${changed === 1 ? '' : 's'} updated` });
    } catch (e) {
      showToast({ kind: 'info', title: 'Import failed', body: (e as Error).message });
    }
  };

  return (
    <div className="card">
      <h3>Backup</h3>
      <p className="note">
        {fmt(read)} issues read on this device. Download a copy any time; importing merges with what's here (newest change wins).
      </p>
      <div className="form-row">
        <button className="btn" onClick={exportFile}>
          Download backup
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()}>
          Import backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

export function AccountPage() {
  useTitle('Account');
  const sync = useSync();
  const pending = useStore((s) => s.pending.length);

  return (
    <>
      <h1 className="page-title">Account</h1>
      <div className="account-grid">
        {sync.phase === 'off' ? (
          <div className="card">
            <h3>Sync isn't set up</h3>
            <p className="note">Progress is saved on this device only. Connect a free Supabase project to sync between devices.</p>
            <a className="btn" href={SETUP_GUIDE} target="_blank" rel="noreferrer" style={{ justifySelf: 'start' }}>
              Setup guide
            </a>
          </div>
        ) : sync.phase === 'signed-out' ? (
          <SignIn />
        ) : (
          <div className="card">
            <h3>Syncing</h3>
            <dl className="kv">
              <dt>Account</dt>
              <dd>{sync.email}</dd>
              <dt>Status</dt>
              <dd>{sync.phase === 'error' ? `Error: ${sync.error}` : sync.phase === 'offline' ? 'Offline — will sync when back online' : sync.phase === 'syncing' ? 'Syncing…' : 'Up to date'}</dd>
              <dt>Last sync</dt>
              <dd>{sync.lastSynced ? new Date(sync.lastSynced).toLocaleTimeString() : '—'}</dd>
              <dt>Waiting</dt>
              <dd>
                {pending} change{pending === 1 ? '' : 's'}
              </dd>
            </dl>
            <div className="form-row">
              <button className="btn primary" onClick={() => void syncNow()} disabled={sync.phase === 'syncing'}>
                Sync now
              </button>
              <button className="btn" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
            <p className="note">Signing out keeps your progress on this device.</p>
          </div>
        )}
        <Backup />
      </div>
    </>
  );
}
