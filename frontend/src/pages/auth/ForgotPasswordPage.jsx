import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Envelope, ArrowLeft, PaperPlaneTilt, CheckCircle } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { forgotPassword } from '../../api/auth';
import AuthShell from '../../components/AuthShell';
import Button from '../../components/Button';
import Input from '../../components/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send reset email');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell eyebrow="Account recovery" headline="Locked out?" accent="Back in a minute."
               blurb="We will email you a single-use link to choose a new password.">
      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div key="sent" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="h-12 w-12 rounded-2xl grid place-items-center mb-5" style={{ background: 'var(--success-bg)', border: '1px solid rgba(45,106,79,0.2)' }}>
              <CheckCircle size={26} weight="fill" className="text-[var(--success)]" />
            </span>
            <h1 className="font-display text-[28px] font-bold tracking-tight">Check your inbox</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
              If <strong className="text-[var(--text)]">{email}</strong> is registered, a reset link is on its way. It expires shortly, so use it soon.
            </p>
            <button type="button" onClick={() => setSent(false)} className="btn-quiet mt-5 -ml-3">Use a different email</button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <h1 className="font-display text-[28px] font-bold tracking-tight">Reset your password</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5">Enter the email you sign in with.</p>
            <form onSubmit={submit} className="mt-7 space-y-5">
              <Input type="email" label="Email" icon={Envelope} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              <Button type="submit" size="lg" loading={saving} className="w-full"><PaperPlaneTilt size={16} weight="fill" /> Send reset link</Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--primary)] hover:text-[var(--accent-text)] transition-colors">
        <ArrowLeft size={14} /> Back to sign in
      </Link>
    </AuthShell>
  );
}
