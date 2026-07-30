import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardSummary, getOccupancyData } from '../../api/reports';
import StatusBadge from '../../components/StatusBadge';
import Button from '../../components/Button';
import LoadingSpinner from '../../components/LoadingSpinner';
import * as echarts from 'echarts';
import {
  Bed, ClipboardText, CalendarBlank, ArrowRight,
  Users, CreditCard, ChartBar, ArrowUpRight, ArrowDownRight,
  SignIn, SignOut, CaretRight, Sparkle, Buildings,
  Warning, CheckCircle, Package,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';

const KashmirMark = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M3 25 L10 11 L14.5 17.5 L19 8 L29 25 Z" fill="currentColor" opacity="0.92" />
    <path d="M3 27.5 Q9 25.5 16 27.5 Q23 29.5 29 27.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.55" />
  </svg>
);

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
      } catch {}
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
        textStyle: { color: '#fff', fontSize: 12, fontFamily: 'DM Sans' },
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
        axisLabel: { fontSize: 10.5, color: '#a8998e', fontFamily: 'DM Sans' },
      },
      yAxis: {
        type: 'value',
        max: 100,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#ede8e0', type: 'dashed' } },
        axisLabel: { fontSize: 10, color: '#a8998e', formatter: '{value}%', fontFamily: 'DM Sans' },
      },
      series: [{
        data: occupancy7.map(d => d.occupancy_percent),
        type: 'bar',
        barWidth: '42%',
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#1a3a5c' },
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
        <div className="h-20 w-20 rounded-2xl flex items-center justify-center mb-6"
          style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))', color: 'var(--accent)', boxShadow: '0 12px 32px rgba(13,33,55,0.18)' }}>
          <KashmirMark size={36} />
        </div>
        <h2 className="font-display mb-2" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}>
          Welcome to Kashmir B2B
        </h2>
        <p className="mb-8 max-w-sm text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Set up your property profile to start receiving bookings from verified agents across India.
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
      <div className="flex items-end justify-between">
        <div>
          <p style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '6px' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="font-display" style={{ fontSize: '2.4rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '-0.03em', lineHeight: 1 }}>
            Dashboard
          </h1>
          <div style={{ marginTop: '8px', display: 'flex', gap: '5px', alignItems: 'center' }}>
            <div style={{ width: '44px', height: '3px', background: 'var(--accent)', borderRadius: '2px' }} />
            <div style={{ width: '12px', height: '3px', background: 'var(--accent)', opacity: 0.3, borderRadius: '2px' }} />
          </div>
        </div>
        {showPending && (
          <button
            onClick={() => navigate('/hotel/bookings')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--warning-bg)', color: 'var(--warning)', border: '1.5px solid rgba(194,130,10,0.3)' }}
          >
            <Warning size={15} weight="fill" />
            {counts.pending} pending
            <CaretRight size={13} weight="bold" />
          </button>
        )}
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Occupancy — dark navy hero */}
        <div className="rounded-xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={{ background: 'linear-gradient(145deg, #0c1e2f 0%, #1a3a5c 100%)', boxShadow: '0 8px 28px rgba(13,33,55,0.25)', minHeight: '148px' }}>
          <div style={{ position: 'absolute', right: '-18px', top: '-18px', width: '88px', height: '88px', borderRadius: '50%', background: 'rgba(200,150,62,0.12)' }} />
          <div style={{ position: 'absolute', right: '18px', bottom: '-24px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(200,150,62,0.07)' }} />
          <p style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)', marginBottom: '8px' }}>
            Tonight's Occupancy
          </p>
          <p className="font-display" style={{ fontSize: '3.2rem', fontWeight: 700, color: 'white', letterSpacing: '-0.04em', lineHeight: 1 }}>
            {occupancy.occupancy_percent}%
          </p>
          <div style={{ marginTop: '10px' }}>
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '7px' }}>
              {occupancy.rooms_occupied} of {occupancy.total_rooms} rooms occupied
            </p>
            <div style={{ height: '4px', background: 'rgba(255,255,255,0.12)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.min(occupancy.occupancy_percent, 100)}%`, background: 'linear-gradient(90deg, #c8963e, #dba94f)', borderRadius: '4px' }} />
            </div>
          </div>
        </div>

        {/* This Week — saffron accent top bar */}
        <div className="rounded-xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)', minHeight: '148px' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, var(--accent), var(--accent-light))', borderRadius: '12px 12px 0 0' }} />
          <p className="section-label" style={{ marginBottom: '10px' }}>This Week</p>
          <p className="font-display" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)', letterSpacing: '-0.02em', lineHeight: 1 }}>
            {formatINR(revenue.this_week)}
          </p>
          <div className="flex items-center gap-1.5" style={{ marginTop: '8px' }}>
            {weekTrend > 0 && <ArrowUpRight size={13} weight="bold" style={{ color: 'var(--success)' }} />}
            {weekTrend < 0 && <ArrowDownRight size={13} weight="bold" style={{ color: 'var(--danger)' }} />}
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: weekTrend > 0 ? 'var(--success)' : weekTrend < 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
              {weekTrend > 0 ? '+' : ''}{weekTrend}%
            </span>
            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>vs last week</span>
          </div>
        </div>

        {/* Confirmed Pipeline — green accent top bar */}
        <div className="rounded-xl p-5 flex flex-col justify-between relative overflow-hidden"
          style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)', minHeight: '148px' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'var(--success)', borderRadius: '12px 12px 0 0' }} />
          <p className="section-label" style={{ marginBottom: '10px' }}>Confirmed Pipeline</p>
          <p className="font-display" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--success)', letterSpacing: '-0.02em', lineHeight: 1 }}>
            {formatINR(revenue.confirmed_pipeline)}
          </p>
          <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '8px' }}>{counts.confirmed} upcoming bookings</p>
        </div>

        {/* Booking Counts */}
        <div className="rounded-xl p-5"
          style={{ background: 'white', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-sm)', minHeight: '148px' }}>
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
        </div>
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
                  <SignOut size={13} weight="bold" style={{ color: '#fcd34d' }} />
                  <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#fcd34d' }}>Check-out</span>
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
                { icon: Bed,           label: 'Rooms',     path: '/hotel/room-types', bg: '#eef3f9', color: '#1a3a5c' },
                { icon: CreditCard,    label: 'Rates',     path: '/hotel/rate-cards', bg: '#fdf4e7', color: '#c8963e' },
                { icon: CalendarBlank, label: 'Inventory', path: '/hotel/inventory',  bg: '#eef3f9', color: '#1a3a5c' },
                { icon: ClipboardText, label: 'Bookings',  path: '/hotel/bookings',   bg: '#edf7f2', color: '#2d6a4f' },
                { icon: Users,         label: 'Agents',    path: '/hotel/rate-plans', bg: '#fdf4e7', color: '#c8963e' },
                { icon: ChartBar,      label: 'Reports',   path: '/hotel/reports',    bg: '#eef3f9', color: '#1a3a5c' },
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
