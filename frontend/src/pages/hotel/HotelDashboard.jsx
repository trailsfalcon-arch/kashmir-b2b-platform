import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardSummary, getOccupancyData } from '../../api/reports';
import StatusBadge from '../../components/StatusBadge';
import Button from '../../components/Button';
import LoadingSpinner from '../../components/LoadingSpinner';
import * as echarts from 'echarts';
import ZaalLogo from '../../components/ZaalLogo';
import {
  Bed, ClipboardText, CalendarBlank, ArrowRight,
  Users, CreditCard, ChartBar, ArrowUpRight, ArrowDownRight,
  SignIn, SignOut, CaretRight, Sparkle, Buildings,
  Warning, CheckCircle, Package,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { Aurora, GlassCard, Reveal, CountUp, ProgressRing } from '../../components/common/Fx';

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatINR(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

export default function HotelDashboard() {
  const [data, setData] = useState(null);
  const [occupancy7, setOccupancy7] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noHotel, setNoHotel] = useState(false);
  const navigate = useNavigate();
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await getDashboardSummary();
      setData(res.data);
      try {
        const today = new Date();
        const end = new Date(); end.setDate(end.getDate() + 6);
        const occRes = await getOccupancyData(
          today.toISOString().split('T')[0],
          end.toISOString().split('T')[0],
        );
        setOccupancy7(occRes.data);
      } catch {
        // Occupancy is optional dashboard data; keep the remaining widgets usable.
      }
    } catch (err) {
      if (err.response?.status === 404) setNoHotel(true);
      else toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!chartRef.current || occupancy7.length === 0) return;
    if (chartInstance.current) chartInstance.current.dispose();
    const chart = echarts.init(chartRef.current, null, { renderer: 'svg' });
    chartInstance.current = chart;
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0c1e2f',
        borderColor: 'rgba(200,150,62,0.4)',
        borderWidth: 1,
        textStyle: { color: '#fff', fontSize: 12, fontFamily: 'Geist' },
        formatter: (params) => {
          const p = params[0];
          const d = occupancy7[p.dataIndex];
          return `<strong>${p.name}</strong><br/>${p.value}% · ${d?.rooms_occupied || 0} / ${d?.total_rooms || 0} rooms`;
        },
      },
      grid: { left: 0, right: 0, top: 12, bottom: 0, containLabel: true },
      xAxis: {
        type: 'category',
        data: occupancy7.map(d => {
          const dt = new Date(d.date + 'T00:00:00');
          return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
        }),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 10.5, color: '#a8998e', fontFamily: 'Geist' },
      },
      yAxis: {
        type: 'value',
        max: 100,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#ede8e0', type: 'dashed' } },
        axisLabel: { fontSize: 10, color: '#a8998e', formatter: '{value}%', fontFamily: 'Geist' },
      },
      series: [{
        data: occupancy7.map(d => d.occupancy_percent),
        type: 'bar',
        barWidth: '42%',
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#16365c' },
            { offset: 1, color: '#2d5986' },
          ]),
        },
        emphasis: {
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#c8963e' },
              { offset: 1, color: '#dba94f' },
            ]),
          },
        },
      }],
    });
    const resize = () => chart.resize();
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); chart.dispose(); };
  }, [occupancy7]);

  if (loading) return <LoadingSpinner size="lg" />;

  if (noHotel) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="mb-6 flex items-center justify-center">
          <ZaalLogo variant="icon" theme="light" size={64} />
        </div>
        <h2 className="font-display mb-2" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}>
          Welcome to Zaal
        </h2>
        <p className="mb-8 max-w-sm text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          B2B Network for Kashmir Hospitality. Set up your property profile to start receiving bookings from verified agents.
        </p>
        <Button onClick={() => navigate('/hotel/profile')}>
          <Sparkle size={16} weight="fill" className="mr-1.5" />
          Create Hotel Profile
        </Button>
      </div>
    );
  }

  const { counts, today_ops, occupancy, revenue, recent_bookings, pending_bookings, room_types } = data;
  const weekTrend = revenue.week_change_percent;
  const showPending = pending_bookings.length > 0;

  return (
    <div className="space-y-6">

      {/* ── Page Header ── */}
      <div className="zaal-aurora zaal-grain relative rounded-3xl px-6 py-7 lg:px-9 lg:py-8 overflow-hidden">
        <Aurora variant="light" />
        <div className="absolute inset-0 zaal-mesh-dark opacity-50 pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div className="animate-fade-up">
            <p style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent-text)', marginBottom: '8px' }}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h1
              className="font-display text-gradient-navy"
              style={{ fontSize: 'clamp(2.2rem, 4vw, 3.1rem)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 0.98 }}
            >
              Dashboard
            </h1>
            <div style={{ marginTop: '12px', display: 'flex', gap: '5px', alignItems: 'center' }}>
              <div style={{ width: '52px', height: '3px', background: 'linear-gradient(90deg, var(--accent), var(--accent-light))', borderRadius: '2px' }} />
              <div style={{ width: '14px', height: '3px', background: 'var(--accent)', opacity: 0.35, borderRadius: '2px' }} />
              <div style={{ width: '5px', height: '3px', background: 'var(--accent)', opacity: 0.2, borderRadius: '2px' }} />
            </div>
          </div>

          {showPending && (
            <button
              onClick={() => navigate('/hotel/bookings')}
              className="btn-accent sheen active-press animate-fade-up delay-2"
              style={{ background: 'linear-gradient(135deg, #c2820a 0%, #d9a22c 100%)' }}
            >
              <Warning size={15} weight="fill" />
              {counts.pending} pending
              <CaretRight size={13} weight="bold" />
            </button>
          )}
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Occupancy hero: liquid glass over navy, iridescent numeral */}
        <GlassCard
          dark
          className="zaal-grain card-3d p-5 flex flex-col justify-between"
          style={{ minHeight: '158px', background: 'linear-gradient(150deg, #071526 0%, #0a1d37 52%, #16365c 100%)' }}
        >
          <div
            className="morph-blob absolute pointer-events-none"
            style={{ right: '-30px', top: '-34px', width: '116px', height: '116px', background: 'radial-gradient(circle, rgba(200,150,62,0.34) 0%, transparent 70%)' }}
          />
          <p style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.50)', marginBottom: '8px', position: 'relative', zIndex: 2 }}>
            Tonight's Occupancy
          </p>
          <p
            className="font-display text-iridescent"
            style={{ fontSize: '3.4rem', fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1, position: 'relative', zIndex: 2 }}
          >
            <CountUp value={occupancy.occupancy_percent} />%
          </p>
          <div style={{ marginTop: '12px', position: 'relative', zIndex: 2 }}>
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.52)', marginBottom: '8px' }}>
              {occupancy.rooms_occupied} of {occupancy.total_rooms} rooms occupied
            </p>
            {/* scaleX rather than width, so the bar animates on the compositor */}
            <div style={{ height: '5px', background: 'rgba(255,255,255,0.12)', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  transformOrigin: 'left',
                  transform: `scaleX(${Math.min(occupancy.occupancy_percent, 100) / 100})`,
                  transition: 'transform 1.4s cubic-bezier(0.16, 1, 0.3, 1)',
                  background: 'linear-gradient(90deg, #c8963e, #f0cd88, #d9a22c)',
                  borderRadius: '4px',
                  boxShadow: '0 0 12px rgba(200,150,62,0.6)',
                }}
              />
            </div>
          </div>
        </GlassCard>

        {/* This Week */}
        <GlassCard
          className="stat-card spotlight p-5 flex flex-col justify-between"
          style={{ minHeight: '158px' }}
        >
          <p className="section-label" style={{ marginBottom: '10px' }}>This Week</p>
          <p className="font-display" style={{ fontSize: '2.05rem', fontWeight: 800, color: 'var(--accent-text)', letterSpacing: '-0.025em', lineHeight: 1 }}>
            <CountUp value={revenue.this_week} format={(v) => formatINR(Math.round(v))} />
          </p>
          <div className="flex items-center gap-1.5" style={{ marginTop: '10px' }}>
            {weekTrend > 0 && <ArrowUpRight size={13} weight="bold" style={{ color: 'var(--success)' }} />}
            {weekTrend < 0 && <ArrowDownRight size={13} weight="bold" style={{ color: 'var(--danger)' }} />}
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: weekTrend > 0 ? 'var(--success)' : weekTrend < 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
              {weekTrend > 0 ? '+' : ''}{weekTrend}%
            </span>
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>vs last week</span>
          </div>
        </GlassCard>

        {/* Confirmed Pipeline */}
        <GlassCard
          className="stat-card spotlight p-5 flex flex-col justify-between"
          style={{ minHeight: '158px' }}
        >
          <p className="section-label" style={{ marginBottom: '10px' }}>Confirmed Pipeline</p>
          <p className="font-display" style={{ fontSize: '2.05rem', fontWeight: 800, color: 'var(--success)', letterSpacing: '-0.025em', lineHeight: 1 }}>
            <CountUp value={revenue.confirmed_pipeline} format={(v) => formatINR(Math.round(v))} />
          </p>
          <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '10px' }}>
            {counts.confirmed} upcoming bookings
          </p>
        </GlassCard>

        {/* Booking Counts */}
        <GlassCard className="stat-card spotlight p-5" style={{ minHeight: '158px' }}>
          <p className="section-label" style={{ marginBottom: '12px' }}>Bookings</p>
          <div className="space-y-2.5">
            {[
              { label: 'Confirmed', value: counts.confirmed, color: 'var(--success)',    bg: 'var(--success-bg)' },
              { label: 'Pending',   value: counts.pending,   color: 'var(--warning)',    bg: 'var(--warning-bg)' },
              { label: 'Completed', value: counts.completed, color: 'var(--text-muted)', bg: 'var(--surface-alt)' },
              { label: 'Cancelled', value: counts.cancelled, color: 'var(--danger)',     bg: 'var(--danger-bg)' },
            ].map(s => (
              <div key={s.label} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{s.label}</span>
                </div>
                <span style={{ fontSize: '11.5px', fontWeight: 700, padding: '1px 9px', borderRadius: '20px', background: s.bg, color: s.color }}>
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* ── Today's Operations ── */}
      {(today_ops.arrivals.length > 0 || today_ops.departures.length > 0) && (
        <div className="rounded-xl p-5"
          style={{ background: 'linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 100%)', boxShadow: '0 8px 24px rgba(13,33,55,0.2)' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(200,150,62,0.2)', border: '1px solid rgba(200,150,62,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CalendarBlank size={14} weight="fill" style={{ color: 'var(--accent)' }} />
              </div>
              <span style={{ color: 'white', fontWeight: 600, fontSize: '13.5px' }}>Today's Operations</span>
            </div>
            {today_ops.tomorrow_arrivals > 0 && (
              <span style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.4)', padding: '4px 10px', borderRadius: '20px', background: 'rgba(255,255,255,0.07)' }}>
                Tomorrow: {today_ops.tomorrow_arrivals} arrival{today_ops.tomorrow_arrivals > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {today_ops.arrivals.map(a => (
              <div key={a.id} className="rounded-lg p-3.5" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="flex items-center gap-1.5 mb-2">
                  <SignIn size={13} weight="bold" style={{ color: '#86efac' }} />
                  <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#86efac' }}>Check-in</span>
                </div>
                <p style={{ color: 'white', fontWeight: 600, fontSize: '13.5px', lineHeight: 1.3 }}>{a.guest_name}</p>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', marginTop: '3px' }}>
                  {a.room_type} · {a.rooms}R · {a.nights}N{a.agent_name && ` · ${a.agent_name}`}
                </p>
              </div>
            ))}
            {today_ops.departures.map(d => (
              <div key={d.id} className="rounded-lg p-3.5" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="flex items-center gap-1.5 mb-2">
                  <SignOut size={13} weight="bold" style={{ color: '#e4bd76' }} />
                  <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#e4bd76' }}>Check-out</span>
                </div>
                <p style={{ color: 'white', fontWeight: 600, fontSize: '13.5px', lineHeight: 1.3 }}>{d.guest_name}</p>
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', marginTop: '3px' }}>
                  {d.room_type} · {d.rooms}R{d.agent_name && ` · ${d.agent_name}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Chart + Quick Actions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Chart */}
        <div className="lg:col-span-3 rounded-xl overflow-hidden"
          style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          <div className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
            <div>
              <h3 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '-0.015em' }}>
                7-Day Occupancy
              </h3>
              <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>Today through next 6 days</p>
            </div>
            <button
              onClick={() => navigate('/hotel/reports')}
              className="flex items-center gap-1"
              style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary)', padding: '6px 12px', borderRadius: '7px', background: 'var(--info-bg)', border: '1px solid rgba(26,58,92,0.12)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-muted)'; e.currentTarget.style.color = 'var(--accent)'; e.currentTarget.style.borderColor = 'rgba(200,150,62,0.25)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'var(--info-bg)'; e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.borderColor = 'rgba(26,58,92,0.12)'; }}
            >
              Full reports <ArrowUpRight size={11} weight="bold" />
            </button>
          </div>
          {occupancy7.length > 0 ? (
            <div ref={chartRef} style={{ height: '220px', padding: '12px 8px 8px' }} />
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center gap-2">
              <ChartBar size={28} weight="thin" style={{ color: 'var(--border-strong)' }} />
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No occupancy data yet</p>
              <p style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Set your inventory to see forecasts</p>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 flex flex-col gap-4">

          {/* Quick Actions */}
          <div className="rounded-xl overflow-hidden"
            style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <div className="px-5 py-3.5" style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
              <h3 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '-0.015em' }}>
                Quick Actions
              </h3>
            </div>
            <div className="p-4 grid grid-cols-3 gap-2">
              {[
                { icon: Bed,           label: 'Rooms',     path: '/hotel/room-types', bg: '#eef3f9', color: '#16365c' },
                { icon: CreditCard,    label: 'Rates',     path: '/hotel/rate-cards', bg: '#fdf4e7', color: '#c8963e' },
                { icon: CalendarBlank, label: 'Inventory', path: '/hotel/inventory',  bg: '#eef3f9', color: '#16365c' },
                { icon: ClipboardText, label: 'Bookings',  path: '/hotel/bookings',   bg: '#edf7f2', color: '#2d6a4f' },
                { icon: Users,         label: 'Agents',    path: '/hotel/rate-plans', bg: '#fdf4e7', color: '#c8963e' },
                { icon: ChartBar,      label: 'Reports',   path: '/hotel/reports',    bg: '#eef3f9', color: '#16365c' },
              ].map(a => (
                <button
                  key={a.label}
                  onClick={() => navigate(a.path)}
                  className="flex flex-col items-center gap-2 py-3.5 rounded-xl transition-all"
                  style={{ background: 'var(--surface)', border: '1.5px solid var(--border)' }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = a.bg;
                    e.currentTarget.style.borderColor = a.color + '55';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.07)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'var(--surface)';
                    e.currentTarget.style.borderColor = 'var(--border)';
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: a.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <a.icon size={18} weight="duotone" style={{ color: a.color }} />
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>{a.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Room Types */}
          {room_types && room_types.length > 0 && (
            <div className="rounded-xl overflow-hidden"
              style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
              <div className="flex items-center justify-between px-5 py-3.5"
                style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
                <h3 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '-0.015em' }}>
                  Room Types
                </h3>
                <button
                  onClick={() => navigate('/hotel/room-types')}
                  style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent)', padding: '4px 12px', borderRadius: '6px', background: 'var(--accent-muted)', border: '1px solid rgba(200,150,62,0.25)' }}
                >
                  Manage
                </button>
              </div>
              <div className="p-4 space-y-2.5">
                {room_types.slice(0, 3).map(rt => (
                  <div key={rt.id} className="flex items-center justify-between py-0.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', flexShrink: 0 }} />
                      <span style={{ fontSize: '13px', color: 'var(--text)', fontWeight: 500 }} className="truncate">{rt.name}</span>
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 10px', borderRadius: '20px', background: 'var(--info-bg)', color: 'var(--primary)', flexShrink: 0, marginLeft: '8px' }}>
                      {rt.total_rooms}R
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Bookings ── */}
      <div className="rounded-xl overflow-hidden"
        style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>

        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div>
            <h3 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '-0.015em' }}>
              {showPending ? 'Action Required' : 'Recent Bookings'}
            </h3>
            <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {showPending
                ? `${pending_bookings.length} booking${pending_bookings.length > 1 ? 's' : ''} awaiting confirmation`
                : 'Latest bookings from agents'}
            </p>
          </div>
          <button
            onClick={() => navigate('/hotel/bookings')}
            className="flex items-center gap-1"
            style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary)', padding: '6px 12px', borderRadius: '7px', background: 'var(--info-bg)', border: '1px solid rgba(26,58,92,0.12)' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-muted)'; e.currentTarget.style.color = 'var(--accent)'; e.currentTarget.style.borderColor = 'rgba(200,150,62,0.25)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--info-bg)'; e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.borderColor = 'rgba(26,58,92,0.12)'; }}
          >
            View all <CaretRight size={13} weight="bold" />
          </button>
        </div>

        {counts.total === 0 ? (
          <div className="py-14 flex flex-col items-center gap-3">
            <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: 'var(--surface-alt)', border: '1.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardText size={24} weight="thin" style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="text-center">
              <p style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text)' }}>No bookings yet</p>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>Bookings from agents will appear here</p>
            </div>
          </div>
        ) : (
          <div>
            {(showPending ? pending_bookings : recent_bookings).slice(0, 6).map((b, idx) => {
              const isLast = idx === Math.min((showPending ? pending_bookings : recent_bookings).length, 6) - 1;
              return (
                <div
                  key={b.id}
                  className="flex items-center justify-between px-5 py-3.5 transition-colors"
                  style={{ borderBottom: isLast ? 'none' : '1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div style={{
                      width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
                      background: b.status === 'pending' ? 'var(--warning)' : b.status === 'confirmed' ? 'var(--success)' : b.status === 'cancelled' ? 'var(--danger)' : 'var(--text-muted)',
                    }} />
                    <div className="min-w-0">
                      <p style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text)' }} className="truncate">{b.guest_name}</p>
                      <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {formatDateShort(b.check_in)} → {formatDateShort(b.check_out)} · {b.nights}N · {b.rooms}R
                        {b.agent_name && <span style={{ color: 'var(--text-muted)' }}> · {b.agent_name}</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text)' }} className="hidden sm:inline">
                      {formatINR(b.final_total)}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
