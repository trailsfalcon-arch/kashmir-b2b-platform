import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Mountain, Eye, EyeOff, Hotel, Briefcase, ArrowRight } from 'lucide-react';
import platform from '../../config/platform';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  // Detect role from URL: /hotel/login → hotel, /agent/login → agent, /login → auto
  const pathRole = location.pathname.includes('/hotel') ? 'hotel'
    : location.pathname.includes('/agent') ? 'agent'
    : null;

  const [activeRole, setActiveRole] = useState(pathRole || 'hotel');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  // Update active role if URL changes
  useEffect(() => {
    if (pathRole) setActiveRole(pathRole);
  }, [pathRole]);

  const roleConfig = platform[activeRole] || platform.hotel;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);

      // Redirect based on actual role from backend, not URL assumption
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
      {/* ── Left panel — role-specific branding ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        {/* Background gradient */}
        <div className={`absolute inset-0 transition-colors duration-500 ${
          activeRole === 'hotel'
            ? 'bg-gradient-to-br from-[#0f2440] via-[#1e3a5f] to-[#2d5a8e]'
            : 'bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460]'
        }`} />

        {/* Decorative circles */}
        <div className="absolute top-20 -left-16 w-64 h-64 bg-white/5 rounded-full" />
        <div className="absolute bottom-32 right-10 w-48 h-48 bg-white/5 rounded-full" />
        <div className="absolute top-1/2 left-1/3 w-32 h-32 bg-white/3 rounded-full" />

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-16 w-full">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-10">
            <div className="h-12 w-12 bg-[var(--accent)] rounded-xl flex items-center justify-center shadow-lg shadow-[var(--accent)]/20">
              <Mountain size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-white text-xl font-bold">{platform.name}</h1>
              <p className="text-white/50 text-sm">{platform.tagline}</p>
            </div>
          </div>

          {/* Role-specific heading */}
          <div className="mb-8">
            <h2 className="text-white text-3xl xl:text-4xl font-bold leading-tight mb-2 transition-all duration-300">
              {roleConfig.loginHeading}<br />{roleConfig.loginSubheading}
            </h2>
            <p className="text-white/60 text-base max-w-md leading-relaxed mt-4">
              {roleConfig.loginDescription}
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-4">
            {roleConfig.stats?.map(([num, label]) => (
              <div key={label} className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/5">
                <p className="text-white text-2xl font-bold">{num}</p>
                <p className="text-white/50 text-sm">{label}</p>
              </div>
            ))}
          </div>

          {/* Bottom trust line */}
          <p className="text-white/30 text-xs mt-12">
            Trusted by hotels and travel agents across India
          </p>
        </div>
      </div>

      {/* ── Right panel — login form ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-[var(--surface)]">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="h-10 w-10 bg-[var(--primary)] rounded-lg flex items-center justify-center">
              <Mountain size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--text)]">{platform.name}</h1>
              <p className="text-xs text-[var(--text-secondary)]">{platform.tagline}</p>
            </div>
          </div>

          {/* Role tabs */}
          <div className="flex items-center bg-white rounded-xl border border-[var(--border)] p-1 mb-8">
            <button
              onClick={() => setActiveRole('hotel')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeRole === 'hotel'
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              <Hotel size={16} />
              I'm a Hotel
            </button>
            <button
              onClick={() => setActiveRole('agent')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeRole === 'agent'
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              <Briefcase size={16} />
              I'm an Agent
            </button>
          </div>

          {/* Heading */}
          <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Sign in</h2>
          <p className="text-[var(--text-secondary)] text-sm mb-8">
            Enter your credentials to access the {roleConfig.portalName}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
				autoComplete="off"
                placeholder={activeRole === 'hotel' ? 'you@hotel.com' : 'you@agency.com'}
                required
                className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-shadow"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent pr-10 transition-shadow"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Mobile stats */}
          <div className="lg:hidden mt-8 pt-6 border-t border-[var(--border)]">
            <div className="grid grid-cols-3 gap-3">
              {roleConfig.stats?.map(([num, label]) => (
                <div key={label} className="text-center">
                  <p className="text-lg font-bold text-[var(--text)]">{num}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-[var(--text-secondary)] mt-8">
            Don't have an account?{' '}
            <Link to="/register" className="text-[var(--primary)] font-medium hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
