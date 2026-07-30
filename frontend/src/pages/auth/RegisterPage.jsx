import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../../api/auth';
import platform from '../../config/platform';
import {
  Mountain, Eye, EyeOff, Hotel, Briefcase, ArrowRight,
  ArrowLeft, User, Mail, Phone, Lock, Building2, MapPin,
  FileText, CheckCircle2, Shield, Globe, Map, Star, Hash, Users
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATES = [
  'Jammu & Kashmir', 'Ladakh', 'Himachal Pradesh', 'Punjab', 'Uttarakhand',
  'Delhi', 'Rajasthan', 'Uttar Pradesh', 'Goa', 'Maharashtra',
  'Karnataka', 'Kerala', 'Tamil Nadu', 'Gujarat', 'Madhya Pradesh',
  'West Bengal', 'Bihar', 'Odisha', 'Assam', 'Meghalaya',
  'Sikkim', 'Arunachal Pradesh', 'Nagaland', 'Manipur', 'Mizoram',
  'Tripura', 'Chhattisgarh', 'Jharkhand', 'Telangana', 'Andhra Pradesh', 'Other',
];

const STEP_LABELS = {
  role: 'Select Role',
  agent_type: 'Agent Type',
  account: 'Account Details',
  property: 'Property Info',
  contacts: 'Contact Details',
  business: 'Business Info',
  review: 'Review & Submit',
};

// Helper: input with icon — defined outside component to prevent re-render focus loss
const IconInput = ({ icon: Icon, label, error, required, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
      {label} {required && <span className="text-red-400">*</span>}
    </label>
    <div className="relative">
      <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
      <input
        {...props}
        className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent ${
          error ? 'border-red-400 bg-red-50' : 'border-[var(--border)] bg-white'
        }`}
      />
    </div>
    {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
  </div>
);

export default function RegisterPage() {
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState('agent');
  const [step, setStep] = useState('role');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    // Account (login)
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    // Common business
    company_name: '',
    gst_number: '',
    address: '',
    city: '',
    state: '',
    // Hotel-specific property
    hotel_star_rating: '',
    hotel_registration_number: '',
    hotel_area: '',
    // Hotel contacts
    owner_name: '',
    owner_phone: '',
    owner_email: '',
    manager_name: '',
    manager_phone: '',
    reservation_phone: '',
    reservation_email: '',
    // Agent-specific
    agent_type: 'local',
    home_state: '',
    destinations_served: [],
  });

  const [errors, setErrors] = useState({});

  // Dynamic steps based on role
  const steps = activeRole === 'agent'
    ? ['role', 'agent_type', 'account', 'business', 'review']
    : ['role', 'account', 'property', 'contacts', 'review'];

  const currentIdx = steps.indexOf(step);

  const updateField = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(e => ({ ...e, [field]: null }));
  };

  const toggleDestination = (regionId) => {
    setForm(f => {
      const current = f.destinations_served;
      if (current.includes(regionId)) {
        return { ...f, destinations_served: current.filter(d => d !== regionId) };
      }
      return { ...f, destinations_served: [...current, regionId] };
    });
  };

  const validateStep = () => {
    const errs = {};

    if (step === 'agent_type') {
      if (!form.home_state) errs.home_state = 'Select your state';
      if (form.agent_type === 'local' && form.destinations_served.length === 0) {
        errs.destinations_served = 'Select at least one destination you serve';
      }
      if (form.agent_type === 'outbound' && form.destinations_served.length === 0) {
        errs.destinations_served = 'Select at least one state you want to access';
      }
    }

    if (step === 'account') {
      if (!form.name.trim()) errs.name = 'Name is required';
      if (!form.email.trim()) errs.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email format';
      if (!form.phone.trim()) errs.phone = 'Phone is required';
      else if (form.phone.replace(/\D/g, '').length < 10) errs.phone = 'Valid phone number required';
      if (!form.password) errs.password = 'Password is required';
      else if (form.password.length < 8) errs.password = 'Minimum 8 characters';
      if (form.password !== form.confirm_password) errs.confirm_password = 'Passwords do not match';
    }

    if (step === 'business') {
      if (!form.company_name.trim()) errs.company_name = 'Agency name is required';
      if (!form.city.trim()) errs.city = 'City is required';
    }

    if (step === 'property') {
      if (!form.company_name.trim()) errs.company_name = 'Hotel name is required';
      if (!form.state) errs.state = 'State is required';
      if (!form.city.trim()) errs.city = 'City is required';
      if (!form.address.trim()) errs.address = 'Property address is required';
      if (!form.hotel_registration_number.trim()) errs.hotel_registration_number = 'Registration number is required for verification';
    }

    if (step === 'contacts') {
      if (!form.owner_name.trim()) errs.owner_name = 'Owner name is required';
      if (!form.owner_phone.trim()) errs.owner_phone = 'Owner phone is required';
      else if (form.owner_phone.replace(/\D/g, '').length < 10) errs.owner_phone = 'Valid phone number required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const goNext = () => {
    if (step === 'role') {
      setStep(activeRole === 'agent' ? 'agent_type' : 'account');
      return;
    }
    if (!validateStep()) return;
    const nextIdx = currentIdx + 1;
    if (nextIdx < steps.length) setStep(steps[nextIdx]);
  };

  const goBack = () => {
    const prevIdx = currentIdx - 1;
    if (prevIdx >= 0) setStep(steps[prevIdx]);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        role: activeRole,
        company_name: form.company_name.trim() || undefined,
        gst_number: form.gst_number.trim() || undefined,
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        state: activeRole === 'hotel' ? form.state : form.home_state,
      };

      if (activeRole === 'agent') {
        payload.agent_type = form.agent_type;
        payload.home_state = form.home_state;
        payload.destinations_served = form.destinations_served;
        payload.subscribed_states = form.agent_type === 'outbound'
          ? form.destinations_served
          : [form.home_state];
      }

      if (activeRole === 'hotel') {
        payload.hotel_star_rating = form.hotel_star_rating || undefined;
        payload.hotel_registration_number = form.hotel_registration_number.trim() || undefined;
        payload.hotel_area = form.hotel_area.trim() || undefined;
        payload.owner_name = form.owner_name.trim() || undefined;
        payload.owner_phone = form.owner_phone.trim() || undefined;
        payload.owner_email = form.owner_email.trim() || undefined;
        payload.manager_name = form.manager_name.trim() || undefined;
        payload.manager_phone = form.manager_phone.trim() || undefined;
        payload.reservation_phone = form.reservation_phone.trim() || undefined;
        payload.reservation_email = form.reservation_email.trim() || undefined;
      }

      await register(payload);
      setSuccess(true);
    } catch (err) {
      const msg = err.response?.data?.message;
      if (Array.isArray(msg)) toast.error(msg[0]);
      else toast.error(msg || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // ── Success screen ──
  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] px-6">
        <div className="max-w-md w-full text-center">
          <div className="h-16 w-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={32} className="text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text)] mb-2">Registration Successful!</h1>
          <p className="text-[var(--text-secondary)] mb-2">
            Your {activeRole === 'hotel' ? 'hotel' : form.agent_type === 'local' ? 'local DMC' : 'outbound agent'} account has been created.
          </p>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-left">
            <div className="flex items-start gap-2">
              <Shield size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900">Verification Required</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Your account needs admin approval before you can log in. This typically takes 24-48 hours.
                  {activeRole === 'hotel' && ' Our team may contact you to verify your property registration details.'}
                  {form.agent_type === 'outbound' && ' Outbound agent access may require a subscription — our team will contact you.'}
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2"
          >
            Go to Login <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  // Left panel messaging
  const leftHeading = activeRole === 'hotel'
    ? ['List your property.', 'Reach verified agents.']
    : form.agent_type === 'local'
      ? ['Your state. Your rates.', 'Best prices guaranteed.']
      : ['Access hotels nationwide.', 'Expand your reach.'];

  const leftDescription = activeRole === 'hotel'
    ? 'Join our network of verified hotels. Set your own rates, manage inventory, and receive bookings from trusted travel agents.'
    : form.agent_type === 'local'
      ? 'As a local DMC, you get the best rates from hotels in your state. Manage ground operations, book rooms, and grow your business with preferred pricing.'
      : 'Access verified hotels across multiple states. Outbound agents can search availability and book at published outbound rates.';

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f2440] via-[#1e3a5f] to-[#2d5a8e]" />
        <div className="absolute top-20 -left-16 w-64 h-64 bg-white/5 rounded-full" />
        <div className="absolute bottom-32 right-10 w-48 h-48 bg-white/5 rounded-full" />

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-16 w-full">
          <div className="flex items-center gap-3 mb-10">
            <div className="h-12 w-12 bg-[var(--accent)] rounded-xl flex items-center justify-center shadow-lg shadow-[var(--accent)]/20">
              <Mountain size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-white text-xl font-bold">{platform.name}</h1>
              <p className="text-white/50 text-sm">{platform.tagline}</p>
            </div>
          </div>

          <h2 className="text-white text-3xl font-bold leading-tight mb-4">
            {leftHeading[0]}<br />{leftHeading[1]}
          </h2>
          <p className="text-white/60 text-base max-w-md leading-relaxed">{leftDescription}</p>

          {/* Step progress */}
          <div className="mt-12">
            <div className="flex items-center gap-2">
              {steps.map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    i < currentIdx ? 'bg-emerald-500 text-white'
                    : i === currentIdx ? 'bg-white text-[var(--primary-dark)]'
                    : 'bg-white/20 text-white/60'
                  }`}>
                    {i < currentIdx ? <CheckCircle2 size={16} /> : i + 1}
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`w-6 h-0.5 ${i < currentIdx ? 'bg-emerald-500' : 'bg-white/20'}`} />
                  )}
                </div>
              ))}
            </div>
            <p className="text-white/40 text-xs mt-3">{STEP_LABELS[step]}</p>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-start justify-center px-6 py-12 bg-[var(--surface)] overflow-y-auto min-h-screen">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="h-10 w-10 bg-[var(--primary)] rounded-lg flex items-center justify-center">
              <Mountain size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--text)]">{platform.name}</h1>
              <p className="text-xs text-[var(--text-secondary)]">Create Account</p>
            </div>
          </div>

          {/* Mobile step bar */}
          <div className="lg:hidden flex items-center gap-1.5 mb-6">
            {steps.map((s, i) => (
              <div key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= currentIdx ? 'bg-[var(--primary)]' : 'bg-[var(--border)]'}`} />
            ))}
          </div>

          {/* ═══ Step: Role ═══ */}
          {step === 'role' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Create an account</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-8">How would you like to use the platform?</p>

              <div className="space-y-3 mb-8">
                <button
                  onClick={() => setActiveRole('hotel')}
                  className={`w-full flex items-start gap-4 p-5 rounded-xl border-2 transition-all text-left ${
                    activeRole === 'hotel' ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border)] hover:border-[var(--primary)]/30'
                  }`}
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 ${activeRole === 'hotel' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-alt)] text-[var(--text-secondary)]'}`}>
                    <Hotel size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">I'm a Hotel</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      List your property, set rates, manage inventory, and receive bookings from travel agents.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => setActiveRole('agent')}
                  className={`w-full flex items-start gap-4 p-5 rounded-xl border-2 transition-all text-left ${
                    activeRole === 'agent' ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border)] hover:border-[var(--primary)]/30'
                  }`}
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 ${activeRole === 'agent' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-alt)] text-[var(--text-secondary)]'}`}>
                    <Briefcase size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">I'm a Travel Agent</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      Search hotels, access competitive rates, and book rooms for your clients.
                    </p>
                  </div>
                </button>
              </div>

              <button onClick={goNext} className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2">
                Continue <ArrowRight size={16} />
              </button>

              <p className="text-center text-xs text-[var(--text-secondary)] mt-6">
                Already have an account? <Link to="/login" className="text-[var(--primary)] font-medium hover:underline">Sign in</Link>
              </p>
            </div>
          )}

          {/* ═══ Step: Agent Type (agents only) ═══ */}
          {step === 'agent_type' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">What type of agent?</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-6">This determines the rates you'll see from hotels</p>

              <div className="space-y-3 mb-6">
                <button
                  onClick={() => updateField('agent_type', 'local')}
                  className={`w-full flex items-start gap-4 p-5 rounded-xl border-2 transition-all text-left ${
                    form.agent_type === 'local' ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border)] hover:border-[var(--primary)]/30'
                  }`}
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 ${form.agent_type === 'local' ? 'bg-emerald-500 text-white' : 'bg-[var(--surface-alt)] text-[var(--text-secondary)]'}`}>
                    <MapPin size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">Local DMC / Destination Agent</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      I'm based in the destination state and handle ground operations. I get the best local rates.
                    </p>
                    <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      Best rates · Local pricing
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => updateField('agent_type', 'outbound')}
                  className={`w-full flex items-start gap-4 p-5 rounded-xl border-2 transition-all text-left ${
                    form.agent_type === 'outbound' ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border)] hover:border-[var(--primary)]/30'
                  }`}
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 ${form.agent_type === 'outbound' ? 'bg-blue-500 text-white' : 'bg-[var(--surface-alt)] text-[var(--text-secondary)]'}`}>
                    <Globe size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">Outbound Travel Agent</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      I'm based in a different state and send clients to other destinations.
                    </p>
                    <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                      Multi-state access · Outbound pricing
                    </span>
                  </div>
                </button>
              </div>

              <div className="mb-5">
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
                  Which state are you based in? <span className="text-red-400">*</span>
                </label>
                <select value={form.home_state} onChange={e => updateField('home_state', e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent bg-white ${errors.home_state ? 'border-red-400 bg-red-50' : 'border-[var(--border)]'}`}
                >
                  <option value="">Select your state</option>
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.home_state && <p className="text-xs text-red-600 mt-1">{errors.home_state}</p>}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
                  {form.agent_type === 'local' ? 'Which destinations do you serve?' : 'Which states do you want access to?'}
                  <span className="text-red-400"> *</span>
                </label>
                <p className="text-xs text-[var(--text-secondary)] mb-3">
                  {form.agent_type === 'local' ? 'Select the regions where you operate' : 'Select the states where you want to book hotels'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {platform.regions.map(region => {
                    const selected = form.destinations_served.includes(region.id);
                    return (
                      <button key={region.id} type="button" onClick={() => toggleDestination(region.id)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-all ${
                          selected ? 'border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary)]/30'
                        }`}
                      >
                        <div className={`h-5 w-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${selected ? 'border-[var(--primary)] bg-[var(--primary)]' : 'border-[var(--border)]'}`}>
                          {selected && <CheckCircle2 size={12} className="text-white" />}
                        </div>
                        <div>
                          <p className="text-xs font-medium">{region.name}</p>
                          <p className="text-[11px] opacity-60">{region.cities.length} cities</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {errors.destinations_served && <p className="text-xs text-red-600 mt-2">{errors.destinations_served}</p>}
              </div>

              {form.agent_type === 'outbound' && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6 text-xs text-blue-700 leading-relaxed">
                  <p className="font-semibold mb-1">Outbound Agent Pricing</p>
                  <p>As an outbound agent, you'll see outbound rates set by hotels — which are different from local DMC rates.</p>
                </div>
              )}

              {form.agent_type === 'local' && form.home_state && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 mb-6 text-xs text-emerald-700 leading-relaxed">
                  <p className="font-semibold mb-1">Local DMC Benefits</p>
                  <p>As a local agent based in {form.home_state}, you'll get the best rates from hotels in your state.</p>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={goBack} className="flex-1 py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2">
                  <ArrowLeft size={16} /> Back
                </button>
                <button onClick={goNext} className="flex-1 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2">
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═══ Step: Account Details ═══ */}
          {step === 'account' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Account Details</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-6">
                {activeRole === 'hotel' ? 'Primary contact person & login credentials' : 'Your login credentials and contact info'}
              </p>

              <div className="space-y-4">
                <IconInput icon={User} label={activeRole === 'hotel' ? 'Contact Person Name' : 'Full Name'} required
                  type="text" value={form.name} onChange={e => updateField('name', e.target.value)}
                  placeholder={activeRole === 'hotel' ? 'Person managing this account' : 'Your full name'}
                  error={errors.name}
                />

                <IconInput icon={Mail} label="Email" required
                  type="email" value={form.email} onChange={e => updateField('email', e.target.value)}
                  placeholder={activeRole === 'hotel' ? 'hotel@example.com' : 'you@agency.com'}
                  error={errors.email}
                />

                <IconInput icon={Phone} label="Phone" required
                  type="tel" value={form.phone} onChange={e => updateField('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  error={errors.phone}
                />

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Password <span className="text-red-400">*</span></label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                    <input type={showPw ? 'text' : 'password'} value={form.password} onChange={e => updateField('password', e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`w-full pl-10 pr-10 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent ${errors.password ? 'border-red-400 bg-red-50' : 'border-[var(--border)] bg-white'}`}
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]">
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Confirm Password <span className="text-red-400">*</span></label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                    <input type={showPw ? 'text' : 'password'} value={form.confirm_password} onChange={e => updateField('confirm_password', e.target.value)}
                      placeholder="Re-enter password"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent ${errors.confirm_password ? 'border-red-400 bg-red-50' : 'border-[var(--border)] bg-white'}`}
                    />
                  </div>
                  {errors.confirm_password && <p className="text-xs text-red-600 mt-1">{errors.confirm_password}</p>}
                </div>

                {activeRole === 'hotel' && (
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
                    This will be the primary login for your hotel portal. You can add more contacts in the next step.
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={goBack} className="flex-1 py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2">
                  <ArrowLeft size={16} /> Back
                </button>
                <button onClick={goNext} className="flex-1 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2">
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═══ Step: Property Info (Hotel only) ═══ */}
          {step === 'property' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Property Information</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-6">Details about your hotel property</p>

              <div className="space-y-4">
                <IconInput icon={Building2} label="Hotel / Property Name" required
                  type="text" value={form.company_name} onChange={e => updateField('company_name', e.target.value)}
                  placeholder="e.g. Dal Lake Grand Hotel"
                  error={errors.company_name}
                />

                {/* Star Rating */}
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Star Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button key={star} type="button" onClick={() => updateField('hotel_star_rating', String(star))}
                        className={`flex items-center gap-1 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                          form.hotel_star_rating === String(star)
                            ? 'border-amber-400 bg-amber-50 text-amber-700'
                            : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-amber-300'
                        }`}
                      >
                        <Star size={14} className={form.hotel_star_rating >= String(star) ? 'text-amber-400 fill-amber-400' : ''} />
                        {star}
                      </button>
                    ))}
                  </div>
                </div>

                <IconInput icon={Hash} label="Hotel Registration / License Number" required
                  type="text" value={form.hotel_registration_number} onChange={e => updateField('hotel_registration_number', e.target.value)}
                  placeholder="e.g. REG/2024/12345 or Tourism Dept License No."
                  error={errors.hotel_registration_number}
                />

                <IconInput icon={FileText} label="GST Number" required={false}
                  type="text" value={form.gst_number} onChange={e => updateField('gst_number', e.target.value.toUpperCase())}
                  placeholder="e.g. 01ABCDE1234F1Z5" maxLength={15}
                />

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">State <span className="text-red-400">*</span></label>
                  <select value={form.state} onChange={e => updateField('state', e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent bg-white ${errors.state ? 'border-red-400 bg-red-50' : 'border-[var(--border)]'}`}
                  >
                    <option value="">Select state</option>
                    {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errors.state && <p className="text-xs text-red-600 mt-1">{errors.state}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <IconInput icon={MapPin} label="City" required
                    type="text" value={form.city} onChange={e => updateField('city', e.target.value)}
                    placeholder="e.g. Srinagar"
                    error={errors.city}
                  />
                  <IconInput icon={Map} label="Area / Locality"
                    type="text" value={form.hotel_area} onChange={e => updateField('hotel_area', e.target.value)}
                    placeholder="e.g. Boulevard Road"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Full Property Address <span className="text-red-400">*</span></label>
                  <textarea value={form.address} onChange={e => updateField('address', e.target.value)}
                    placeholder="Complete property address including landmark"
                    rows={2}
                    className={`w-full px-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent resize-none ${
                      errors.address ? 'border-red-400 bg-red-50' : 'border-[var(--border)] bg-white'
                    }`}
                  />
                  {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address}</p>}
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={goBack} className="flex-1 py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2">
                  <ArrowLeft size={16} /> Back
                </button>
                <button onClick={goNext} className="flex-1 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2">
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═══ Step: Contact Details (Hotel only) ═══ */}
          {step === 'contacts' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Contact Details</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-6">Owner, manager, and reservation contacts</p>

              {/* Owner */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-7 w-7 rounded-md bg-amber-50 flex items-center justify-center">
                    <Shield size={14} className="text-amber-600" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text)]">Property Owner</h3>
                  <span className="text-[10px] font-medium text-red-400 bg-red-50 px-1.5 py-0.5 rounded">Required</span>
                </div>
                <div className="space-y-3">
                  <IconInput icon={User} label="Owner Name" required
                    type="text" value={form.owner_name} onChange={e => updateField('owner_name', e.target.value)}
                    placeholder="Full name of property owner"
                    error={errors.owner_name}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <IconInput icon={Phone} label="Owner Phone" required
                      type="tel" value={form.owner_phone} onChange={e => updateField('owner_phone', e.target.value)}
                      placeholder="+91 98765 43210"
                      error={errors.owner_phone}
                    />
                    <IconInput icon={Mail} label="Owner Email"
                      type="email" value={form.owner_email} onChange={e => updateField('owner_email', e.target.value)}
                      placeholder="owner@hotel.com"
                    />
                  </div>
                </div>
              </div>

              {/* Manager */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-7 w-7 rounded-md bg-blue-50 flex items-center justify-center">
                    <Users size={14} className="text-blue-600" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text)]">Hotel Manager</h3>
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-gray-100 px-1.5 py-0.5 rounded">Optional</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <IconInput icon={User} label="Manager Name"
                    type="text" value={form.manager_name} onChange={e => updateField('manager_name', e.target.value)}
                    placeholder="Hotel manager name"
                  />
                  <IconInput icon={Phone} label="Manager Phone"
                    type="tel" value={form.manager_phone} onChange={e => updateField('manager_phone', e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              {/* Reservation Desk */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-7 w-7 rounded-md bg-emerald-50 flex items-center justify-center">
                    <Phone size={14} className="text-emerald-600" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text)]">Reservation Desk</h3>
                  <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-gray-100 px-1.5 py-0.5 rounded">Optional</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <IconInput icon={Phone} label="Reservation Phone"
                    type="tel" value={form.reservation_phone} onChange={e => updateField('reservation_phone', e.target.value)}
                    placeholder="Landline or mobile"
                  />
                  <IconInput icon={Mail} label="Reservation Email"
                    type="email" value={form.reservation_email} onChange={e => updateField('reservation_email', e.target.value)}
                    placeholder="reservations@hotel.com"
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-4 text-xs text-blue-700">
                Owner details are used for verification. Manager and reservation contacts are shared with agents for booking coordination.
              </div>

              <div className="flex gap-3">
                <button onClick={goBack} className="flex-1 py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2">
                  <ArrowLeft size={16} /> Back
                </button>
                <button onClick={goNext} className="flex-1 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2">
                  Review <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═══ Step: Business Info (Agent only) ═══ */}
          {step === 'business' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Agency Details</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-6">Your company and business details</p>

              <div className="space-y-4">
                <IconInput icon={Building2} label="Agency / Company Name" required
                  type="text" value={form.company_name} onChange={e => updateField('company_name', e.target.value)}
                  placeholder="e.g. Kashmir Travels Pvt Ltd"
                  error={errors.company_name}
                />

                <IconInput icon={FileText} label="GST Number"
                  type="text" value={form.gst_number} onChange={e => updateField('gst_number', e.target.value.toUpperCase())}
                  placeholder="e.g. 01ABCDE1234F1Z5" maxLength={15}
                />

                <IconInput icon={MapPin} label="City" required
                  type="text" value={form.city} onChange={e => updateField('city', e.target.value)}
                  placeholder="e.g. Srinagar"
                  error={errors.city}
                />

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Office Address (optional)</label>
                  <textarea value={form.address} onChange={e => updateField('address', e.target.value)}
                    placeholder="Your office address"
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={goBack} className="flex-1 py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2">
                  <ArrowLeft size={16} /> Back
                </button>
                <button onClick={goNext} className="flex-1 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2">
                  Review <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ═══ Step: Review ═══ */}
          {step === 'review' && (
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Review & Submit</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-6">Confirm your details before submitting</p>

              <div className="bg-white rounded-xl border border-[var(--border)] divide-y divide-[var(--border)] mb-6">
                {/* Account type header */}
                <div className="px-4 py-3 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center">
                    {activeRole === 'hotel' ? <Hotel size={18} /> : <Briefcase size={18} />}
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Account Type</p>
                    <p className="text-sm font-medium text-[var(--text)] capitalize">
                      {activeRole === 'hotel' ? 'Hotel' : form.agent_type === 'local' ? 'Local DMC' : 'Outbound Agent'}
                    </p>
                  </div>
                </div>

                {/* Account details section */}
                <div className="px-4 py-2">
                  <p className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mt-1">Account</p>
                </div>
                {[
                  [activeRole === 'hotel' ? 'Contact Person' : 'Name', form.name],
                  ['Email', form.email],
                  ['Phone', form.phone],
                ].map(([label, value]) => (
                  <div key={label} className="px-4 py-2.5 flex justify-between">
                    <span className="text-xs text-[var(--text-secondary)]">{label}</span>
                    <span className="text-sm font-medium text-[var(--text)] text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}

                {/* Property / Business section */}
                <div className="px-4 py-2">
                  <p className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mt-1">
                    {activeRole === 'hotel' ? 'Property' : 'Business'}
                  </p>
                </div>
                {[
                  [activeRole === 'hotel' ? 'Hotel Name' : 'Agency', form.company_name],
                  form.hotel_star_rating && ['Star Rating', `${form.hotel_star_rating} Star`],
                  form.hotel_registration_number && ['Registration No.', form.hotel_registration_number],
                  form.gst_number && ['GST', form.gst_number],
                  activeRole === 'agent' && form.home_state && ['Based in', form.home_state],
                  form.state && activeRole === 'hotel' && ['State', form.state],
                  form.city && ['City', form.city],
                  form.hotel_area && ['Area', form.hotel_area],
                  form.address && ['Address', form.address],
                ].filter(Boolean).map(([label, value]) => (
                  <div key={label} className="px-4 py-2.5 flex justify-between">
                    <span className="text-xs text-[var(--text-secondary)]">{label}</span>
                    <span className="text-sm font-medium text-[var(--text)] text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}

                {/* Contacts section (hotel) */}
                {activeRole === 'hotel' && (form.owner_name || form.manager_name) && (
                  <>
                    <div className="px-4 py-2">
                      <p className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider mt-1">Contacts</p>
                    </div>
                    {[
                      form.owner_name && ['Owner', `${form.owner_name}${form.owner_phone ? ` · ${form.owner_phone}` : ''}`],
                      form.manager_name && ['Manager', `${form.manager_name}${form.manager_phone ? ` · ${form.manager_phone}` : ''}`],
                      form.reservation_phone && ['Reservations', `${form.reservation_phone}${form.reservation_email ? ` · ${form.reservation_email}` : ''}`],
                    ].filter(Boolean).map(([label, value]) => (
                      <div key={label} className="px-4 py-2.5 flex justify-between">
                        <span className="text-xs text-[var(--text-secondary)]">{label}</span>
                        <span className="text-sm font-medium text-[var(--text)] text-right max-w-[65%] truncate">{value}</span>
                      </div>
                    ))}
                  </>
                )}

                {/* Destinations (agent) */}
                {activeRole === 'agent' && form.destinations_served.length > 0 && (
                  <div className="px-4 py-2.5 flex justify-between">
                    <span className="text-xs text-[var(--text-secondary)]">Destinations</span>
                    <span className="text-sm font-medium text-[var(--text)] text-right max-w-[60%] truncate">
                      {form.destinations_served.map(d => platform.regions.find(r => r.id === d)?.name || d).join(', ')}
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6 text-xs text-blue-700 leading-relaxed">
                <p>By creating an account, you agree to the platform terms and conditions. Your account will be verified by the admin team before activation.
                {activeRole === 'hotel' && ' We may contact the property owner for registration verification.'}
                </p>
              </div>

              <div className="flex gap-3">
                <button onClick={goBack} className="flex-1 py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2">
                  <ArrowLeft size={16} /> Back
                </button>
                <button onClick={handleSubmit} disabled={loading}
                  className="flex-1 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><CheckCircle2 size={16} /> Create Account</>}
                </button>
              </div>

              <p className="text-center text-xs text-[var(--text-secondary)] mt-6">
                Already have an account? <Link to="/login" className="text-[var(--primary)] font-medium hover:underline">Sign in</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
