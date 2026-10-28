import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, Building2, MapPin, Shield,
  CheckCircle2, AlertTriangle, Calendar
} from 'lucide-react';
import ChangePassword from '../../components/ChangePassword';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { updateUser } from '../../api/users';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';

export default function AgentProfilePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(null);

  if (!user) return null;

  const fields = [
    { icon: User, label: 'Name', value: user.name },
    { icon: Mail, label: 'Email', value: user.email },
    { icon: Phone, label: 'Phone', value: user.phone },
    { icon: Building2, label: 'Company', value: user.company_name || '—' },
    { icon: MapPin, label: 'City', value: user.city || '—' },
    { icon: MapPin, label: 'State', value: user.state || '—' },
    { icon: Shield, label: 'GST Number', value: user.gst_number || '—' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        eyebrow="Your agency"
        title="My Profile"
        description="Your account and company information"
      />

      {/* Profile card */}
      <div className="card card-static overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#071526] to-[#16365c] px-6 py-8">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-[var(--accent)] flex items-center justify-center text-white text-2xl font-bold shadow-lg">
              {user.name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{user.name}</h2>
              <p className="text-white/60 text-sm">{user.company_name || 'Travel Agent'}</p>
              <div className="flex items-center gap-2 mt-1.5">
                {user.is_verified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">
                    <CheckCircle2 size={11} /> Verified Agent
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full">
                    <AlertTriangle size={11} /> Pending Verification
                  </span>
                )}
                <span className="text-xs text-white/40 capitalize">{user.role}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="p-6">
          <div className="space-y-4">
            {fields.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 py-2 border-b border-[var(--border)] last:border-0">
                <div className="h-9 w-9 rounded-lg bg-[var(--surface-alt)] flex items-center justify-center flex-shrink-0">
                  <Icon size={16} className="text-[var(--text-secondary)]" />
                </div>
                <div>
                  <p className="text-xs text-[var(--text-secondary)]">{label}</p>
                  <p className="text-sm font-medium text-[var(--text)]">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {user.address && !edit && (
            <div className="mt-4 bg-[var(--surface-alt)] rounded-lg p-4">
              <p className="text-xs text-[var(--text-secondary)] mb-1">Address</p>
              <p className="text-sm text-[var(--text)]">{user.address}</p>
            </div>
          )}
          <div className="mt-4">
            {edit ? (
              <form className="space-y-3" onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await updateUser(user.id, edit);
                  await refreshUser();
                  setEdit(null);
                  toast.success('Profile updated');
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Update failed');
                }
              }}>
                <Input label="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                <Input label="Phone" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
                <Input label="Company" value={edit.company_name || ''} onChange={(e) => setEdit({ ...edit, company_name: e.target.value })} />
                <Input label="City" value={edit.city || ''} onChange={(e) => setEdit({ ...edit, city: e.target.value })} />
                <Input label="Address" value={edit.address || ''} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
                <div className="flex gap-2">
                  <Button type="submit">Save</Button>
                  <Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button>
                </div>
              </form>
            ) : (
              <Button variant="secondary" onClick={() => setEdit({ name: user.name, phone: user.phone, company_name: user.company_name, city: user.city, address: user.address })}>Edit profile</Button>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between">
            <div className="text-xs text-[var(--text-secondary)]">
              <Calendar size={12} className="inline mr-1" />
              Member since {new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* Change Password */}
      <ChangePassword />

      {/* Info note */}
      <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-xs text-blue-700">
        <p className="font-semibold mb-1">Need to update your details?</p>
        <p>Contact the platform admin to update your company information, GST details, or verification status.</p>
      </div>
    </div>
  );
}
