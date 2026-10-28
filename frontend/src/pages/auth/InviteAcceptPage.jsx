import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Buildings, MapPin, LockKey, WarningCircle, ArrowRight } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { getInvite, acceptInvite } from '../../api/auth';
import { useAuth } from '../../contexts/AuthContext';
import AuthShell from '../../components/AuthShell';
import Button from '../../components/Button';
import Input from '../../components/Input';
import PasswordStrength from '../../components/PasswordStrength';
import { Skeleton } from '../../components/Skeleton';

export default function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { acceptSession } = useAuth();
  const [invite, setInvite] = useState(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getInvite(token)
      .then((res) => setInvite(res.data))
      .catch((err) => setError(err.response?.data?.message || 'This invite link is not valid'))
      .finally(() => setLoading(false));
  }, [token]);

  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try {
      const res = await acceptInvite(token, { password });
      acceptSession(res.data.user, res.data.access_token);
      toast.success(res.data.message || 'Welcome to Zaal');
      navigate('/hotel/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept invite');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Your listing is ready"
      headline="Welcome to"
      accent="the Zaal network."
      blurb="Verified travel agents across India search live availability and book you directly, with your own rates for local and outbound agents."
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div>
          <span className="h-12 w-12 rounded-2xl grid place-items-center mb-5" style={{ background: 'var(--danger-bg)', border: '1px solid rgba(179,38,58,0.18)' }}>
            <WarningCircle size={24} weight="fill" className="text-[var(--danger)]" />
          </span>
          <h1 className="font-display text-[28px] font-bold tracking-tight">This link cannot be used</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">{error}</p>
          <Link to="/login" className="btn-ghost mt-7 w-full">Go to sign in <ArrowRight size={14} /></Link>
        </div>
      ) : (
        <>
          <h1 className="font-display text-[28px] font-bold tracking-tight">Activate your listing</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">Set a password to take over the account we prepared for you.</p>

          <div className="mt-6 rounded-2xl p-4 relative overflow-hidden"
               style={{ background: 'linear-gradient(150deg,#fff,var(--surface-alt))', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <div className="absolute right-0 top-0 h-full w-1" style={{ background: 'linear-gradient(180deg,var(--accent),var(--accent-light))' }} />
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 rounded-xl grid place-items-center zaal-gradient-navy flex-shrink-0">
                <Buildings size={20} weight="light" style={{ color: 'var(--accent-light)' }} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[18px] font-bold truncate">{invite.hotel_name}</p>
                <p className="text-[12.5px] text-[var(--text-secondary)] flex items-center gap-1"><MapPin size={12} /> {invite.city}</p>
              </div>
            </div>
            <p className="text-[12px] text-[var(--text-muted)] mt-3">Signing in as {invite.owner_name} ({invite.email})</p>
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <Input type="password" label="New password" icon={LockKey} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
              <PasswordStrength password={password} />
            </div>
            <Input type="password" label="Confirm password" icon={LockKey} value={confirm} onChange={(e) => setConfirm(e.target.value)} required
                   autoComplete="new-password" error={mismatch ? 'Passwords do not match' : undefined} />
            <Button type="submit" size="lg" loading={saving} className="w-full">Activate listing <ArrowRight size={16} /></Button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
