import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, Hotel, Briefcase, ArrowRight, ShieldCheck } from 'lucide-react';
import platform from '../../config/platform';
import ZaalLogo from '../../components/ZaalLogo';
import { Aurora, GlassCard } from '../../components/common/Fx';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  // Detect role from URL: /hotel/login -> hotel, /agent/login -> agent, /login -> auto
  const pathRole = location.pathname.includes('/hotel') ? 'hotel'
    : location.pathname.includes('/agent') ? 'agent'
    : null;

  const [activeRole, setActiveRole] = useState(pathRole || 'hotel');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (pathRole) setActiveRole(pathRole);
  }, [pathRole]);

  const roleConfig = platform[activeRole] || platform.hotel;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}`);

      // Redirect on the role the backend returns, not the URL assumption
      if (user.role === 'hotel') navigate(platform.hotel.dashboardHome);
      else if (user.role === 'agent') navigate(platform.agent.dashboardHome);
      else if (user.role === 'admin') navigate(platform.admin.dashboardHome);
      else navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">

      {/* ══ Left: brand panel ══ */}
      <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden zaal-gradient-navy zaal-aurora zaal-grain">

        {/* drifting aurora light field */}
        <Aurora variant="dark" />

        {/* woven net texture */}
        <div className="absolute inset-0 zaal-mesh opacity-70 pointer-events-none" />

        {/* liquid morphing accent, echoes the mesh core of the mark */}
        <div
          className="morph-blob absolute pointer-events-none"
          style={{
            left: '-7rem', top: '18%', width: '20rem', height: '20rem',
            background: 'radial-gradient(circle, rgba(200,150,62,0.22) 0%, transparent 68%)',
          }}
        />

        {/* slow-rotating mesh ring, echoes the logo mark */}
        <div className="absolute -right-28 top-1/2 -translate-y-1/2 opacity-[0.07] animate-spin-slow pointer-events-none">
          <div className="w-[30rem] h-[30rem] border-[3px] border-white rotate-45"
               style={{ borderRadius: '3rem' }} />
        </div>

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20 w-full">

          <div className="mb-12 animate-fade-up">
            <ZaalLogo variant="full" theme="dark" size={46} />
          </div>

          <div className="mb-10 animate-fade-up delay-1">
            <h2
              className="font-display text-white text-4xl xl:text-[3.25rem] font-bold leading-[1.08] tracking-tight"
              style={{ textShadow: '0 6px 28px rgba(0,0,0,0.30)' }}
            >
              {roleConfig.loginHeading}
              <br />
              <span className="shimmer-text">{roleConfig.loginSubheading}</span>
            </h2>
            <p className="text-white/55 text-[15px] max-w-md leading-relaxed mt-6">
              {roleConfig.loginDescription}
            </p>
          </div>

          {/* stat cards with 3D tilt */}
          <div className="tilt-scene grid grid-cols-3 gap-4 animate-fade-up delay-2">
            {roleConfig.stats?.map(([num, label], i) => (
              <GlassCard
                key={label}
                dark
                conic
                className="card-3d p-5 cursor-default"
                style={{ animationDelay: `${0.24 + i * 0.08}s` }}
              >
                <p className="font-display text-white text-[28px] font-bold leading-none">{num}</p>
                <p className="text-white/45 text-[12px] mt-2 tracking-wide">{label}</p>
              </GlassCard>
            ))}
          </div>

          <div className="flex items-center gap-2 mt-14 animate-fade-up delay-4">
            <ShieldCheck size={14} className="text-[var(--accent)]" />
            <p className="text-white/35 text-xs tracking-wide">
              Verified hotels and travel agents across India
            </p>
          </div>
        </div>
      </div>

      {/* ══ Right: form panel ══ */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative zaal-gradient-surface">
        <div className="absolute inset-0 zaal-mesh-dark opacity-40 pointer-events-none" />

        <div className="w-full max-w-sm relative z-10 animate-fade-up">

          <div className="lg:hidden mb-9">
            <ZaalLogo variant="full" theme="light" size={36} />
          </div>

          {/* role tabs with sliding indicator */}
          <div className="relative flex items-center bg-white rounded-2xl border border-[var(--border)] p-1.5 mb-9 shadow-[var(--shadow-sm)]">
            <span
              className="absolute top-1.5 bottom-1.5 w-[calc(50%-0.375rem)] rounded-xl zaal-gradient-navy shadow-[var(--shadow-md)]"
              style={{
                left: activeRole === 'hotel' ? '0.375rem' : 'calc(50% + 0rem)',
                transition: 'left 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            />
            {[
              { key: 'hotel', label: "I'm a Hotel", Icon: Hotel },
              { key: 'agent', label: "I'm an Agent", Icon: Briefcase },
            ].map(({ key, label, Icon }) => (
              <button
                key={key}
                onClick={() => setActiveRole(key)}
                className="relative z-10 flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold transition-colors duration-300"
                style={{ color: activeRole === key ? '#fff' : 'var(--text-secondary)' }}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>

          <h2 className="font-display text-[28px] font-bold text-[var(--text)] mb-1.5 tracking-tight">
            Sign in
          </h2>
          <p className="text-[var(--text-secondary)] text-sm mb-8">
            Access the {roleConfig.portalName}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[12.5px] font-semibold text-[var(--text)] mb-2 tracking-wide">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                placeholder={activeRole === 'hotel' ? 'you@hotel.com' : 'you@agency.com'}
                required
                className="input-base"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[var(--text)] mb-2 tracking-wide">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="input-base pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200"
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary sheen active-press w-full py-3 text-[14px]"
            >
              {loading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} />
                </>
              )}
            </button>
            <p className="text-center text-[13px] mt-3">
              <Link to="/forgot-password" className="text-[var(--primary)] font-medium">Forgot password?</Link>
            </p>
          </form>

          {/* mobile stats */}
          <div className="lg:hidden mt-9 pt-6 border-t border-[var(--border)]">
            <div className="grid grid-cols-3 gap-3">
              {roleConfig.stats?.map(([num, label]) => (
                <div key={label} className="text-center">
                  <p className="font-display text-lg font-bold text-[var(--text)]">{num}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-[13px] text-[var(--text-secondary)] mt-9">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[var(--primary)] hover:text-[var(--accent)] transition-colors duration-200"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
