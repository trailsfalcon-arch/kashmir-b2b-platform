import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LockKey, ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { resetPassword } from '../../api/auth';
import AuthShell from '../../components/AuthShell';
import Button from '../../components/Button';
import Input from '../../components/Input';
import PasswordStrength from '../../components/PasswordStrength';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try {
      const res = await resetPassword(token, password);
      toast.success(res.data.message || 'Password updated');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'This reset link is not valid');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell eyebrow="Account recovery" headline="A fresh start," accent="securely."
               blurb="Choose a password you do not use anywhere else. Twelve characters or more is best.">
      <h1 className="font-display text-[28px] font-bold tracking-tight">Choose a new password</h1>
      <p className="text-sm text-[var(--text-secondary)] mt-1.5">This link works once.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <div>
          <Input type="password" label="New password" icon={LockKey} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          <PasswordStrength password={password} />
        </div>
        <Input type="password" label="Confirm password" icon={LockKey} value={confirm} onChange={(e) => setConfirm(e.target.value)} required
               autoComplete="new-password" error={mismatch ? 'Passwords do not match' : undefined} />
        <Button type="submit" size="lg" loading={saving} className="w-full">Update password <ArrowRight size={16} /></Button>
      </form>
      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--primary)] hover:text-[var(--accent-text)] transition-colors">
        <ArrowLeft size={14} /> Back to sign in
      </Link>
    </AuthShell>
  );
}
