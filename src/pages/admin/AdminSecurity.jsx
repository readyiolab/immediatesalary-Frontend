import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiErrorMessage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const IDENTIFIER_TYPES = ['ip', 'device_id', 'pan', 'bank_account', 'mobile', 'email'];

export default function AdminSecurity() {
  const [status, setStatus] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [blocked, setBlocked] = useState([]);
  const [blockType, setBlockType] = useState('ip');
  const [blockValue, setBlockValue] = useState('');
  const [blockReason, setBlockReason] = useState('');

  const load = async () => {
    const [statusRes, sessionRes, blockedRes] = await Promise.all([
      adminAPI.getStaff2FAStatus(),
      adminAPI.getOwnAdminSessions(),
      adminAPI.getBlockedIdentifiers({ activeOnly: 1, limit: 50 }),
    ]);
    if (statusRes.status === 1) setStatus(statusRes.data);
    if (sessionRes.status === 1) setSessions(sessionRes.data?.sessions || []);
    if (blockedRes.status === 1) setBlocked(blockedRes.data?.items || []);
  };

  useEffect(() => {
    load().catch((err) => setError(getApiErrorMessage(err, 'Could not load security settings.')));
  }, []);

  const revoke = async (sessionId) => {
    setError('');
    try {
      await adminAPI.revokeOwnAdminSession(sessionId);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not revoke that session.'));
    }
  };

  const disable = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await adminAPI.disableStaff2FA({ password, code });
      if (res.status === 1) {
        setMessage('Authenticator turned off.');
        setPassword('');
        setCode('');
        await load();
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not turn off authenticator.'));
    }
  };

  const addBlock = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await adminAPI.addBlockedIdentifier({
        identifier_type: blockType,
        identifier_value: blockValue,
        reason: blockReason,
      });
      setBlockValue('');
      setBlockReason('');
      setMessage('Identifier blocked.');
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not block identifier.'));
    }
  };

  const removeBlock = async (id) => {
    setError('');
    try {
      await adminAPI.removeBlockedIdentifier(id);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not remove block.'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Security</h1>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-600">
          Authenticator: {status?.twoFactorEnabled ? 'On' : 'Off'}
          {status?.enforcement === 'required' ? ' · Required for your role' : ''}
        </p>
        {status?.twoFactorEnabled && status?.enforcement !== 'required' ? (
          <form onSubmit={disable} className="mt-3 flex flex-wrap gap-2">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Current password" className="max-w-xs" />
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Authenticator code" className="max-w-[180px]" />
            <Button type="submit" variant="outline">Turn off</Button>
          </form>
        ) : null}
      </section>
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Your sessions</h2>
        {sessions.length === 0 ? <p className="mt-2 text-sm text-slate-500">No active sessions recorded.</p> : (
          <ul className="mt-3 divide-y divide-slate-100">
            {sessions.map((session) => (
              <li key={session.session_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  {session.browser_name || 'Browser'} · {session.os_name || 'Device'} · {session.ip_address || 'IP unavailable'}
                </span>
                <Button type="button" size="sm" variant="outline" onClick={() => revoke(session.session_id)}>Revoke</Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Blocked identifiers</h2>
        <p className="mt-1 text-xs text-slate-500">
          Blocks IP / device / PAN / mobile / email / bank at signup, login, and loan submit (risk engine).
        </p>
        <form onSubmit={addBlock} className="mt-3 flex flex-wrap gap-2">
          <select
            value={blockType}
            onChange={(e) => setBlockType(e.target.value)}
            className="h-9 rounded-md border border-slate-200 bg-white px-2 text-sm"
          >
            {IDENTIFIER_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <Input value={blockValue} onChange={(e) => setBlockValue(e.target.value)} placeholder="Value" className="max-w-xs" required />
          <Input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Reason" className="max-w-xs" required />
          <Button type="submit">Block</Button>
        </form>
        {blocked.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No active blocks.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {blocked.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  <span className="font-medium">{row.identifier_type}</span>
                  {' · '}
                  {row.identifier_value}
                  {row.reason ? ` — ${row.reason}` : ''}
                </span>
                <Button type="button" size="sm" variant="outline" onClick={() => removeBlock(row.id)}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
