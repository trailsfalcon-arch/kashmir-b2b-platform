import { useState, useEffect, useRef } from 'react';
import {
  getOccupancyData, getRevenueData, getTopAgents,
  getRoomTypePerformance, getCancellationData,
} from '../../api/reports';
import LoadingSpinner from '../../components/LoadingSpinner';
import Select from '../../components/Select';
import * as echarts from 'echarts';
import {
  BarChart3, TrendingUp, Users, BedDouble, XCircle,
  Calendar, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import toast from 'react-hot-toast';

// ── Chart wrapper ──
function Chart({ options, height = '320px', className = '' }) {
  const ref = useRef(null);
  const instance = useRef(null);

  useEffect(() => {
    if (!ref.current || !options) return;
    if (instance.current) instance.current.dispose();
    const chart = echarts.init(ref.current);
    instance.current = chart;
    chart.setOption(options);
    const resize = () => chart.resize();
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); chart.dispose(); };
  }, [options]);

  return <div ref={ref} style={{ height }} className={className} />;
}

// ── Date helpers ──
function getDateRange(period) {
  const end = new Date();
  const start = new Date();
  if (period === '7d') start.setDate(start.getDate() - 7);
  else if (period === '30d') start.setDate(start.getDate() - 30);
  else if (period === '90d') start.setDate(start.getDate() - 90);
  else start.setMonth(start.getMonth() - 6);
  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

function formatMonth(ym) {
  const [y, m] = ym.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[parseInt(m, 10) - 1]} ${y.slice(2)}`;
}

export default function ReportsPage() {
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);

  const [occupancy, setOccupancy] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [topAgentsVolume, setTopAgentsVolume] = useState([]);
  const [topAgentsRevenue, setTopAgentsRevenue] = useState([]);
  const [roomPerf, setRoomPerf] = useState([]);
  const [cancellations, setCancellations] = useState(null);

  useEffect(() => { loadAll(); }, [period]);

  const loadAll = async () => {
    setLoading(true);
    const { start, end } = getDateRange(period);
    const months = period === '7d' ? 2 : period === '30d' ? 3 : period === '90d' ? 6 : 6;

    try {
      const [occRes, revRes, agVolRes, agRevRes, rtRes, cancelRes] = await Promise.allSettled([
        getOccupancyData(start, end),
        getRevenueData('monthly', months),
        getTopAgents('volume', 10),
        getTopAgents('revenue', 10),
        getRoomTypePerformance(),
        getCancellationData(),
      ]);

      if (occRes.status === 'fulfilled') setOccupancy(occRes.value.data);
      if (revRes.status === 'fulfilled') setRevenue(revRes.value.data);
      if (agVolRes.status === 'fulfilled') setTopAgentsVolume(agVolRes.value.data);
      if (agRevRes.status === 'fulfilled') setTopAgentsRevenue(agRevRes.value.data);
      if (rtRes.status === 'fulfilled') setRoomPerf(rtRes.value.data);
      if (cancelRes.status === 'fulfilled') setCancellations(cancelRes.value.data);
    } catch {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  // ── Chart configs ──
  const occupancyChartOptions = occupancy.length > 0 ? {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const p = params[0];
        const d = occupancy[p.dataIndex];
        return `<strong>${p.name}</strong><br/>Occupancy: ${p.value}%<br/>${d?.rooms_occupied} of ${d?.total_rooms} rooms`;
      },
    },
    grid: { left: 12, right: 12, top: 24, bottom: 24, containLabel: true },
    xAxis: {
      type: 'category',
      data: occupancy.map(d => {
        const dt = new Date(d.date + 'T00:00:00');
        return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      }),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 10, color: '#94a3b8', rotate: occupancy.length > 14 ? 45 : 0 },
    },
    yAxis: {
      type: 'value', max: 100,
      axisLine: { show: false }, axisTick: { show: false },
      splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } },
      axisLabel: { fontSize: 10, color: '#94a3b8', formatter: '{value}%' },
    },
    series: [{
      data: occupancy.map(d => d.occupancy_percent),
      type: 'line', smooth: true, symbol: 'none',
      lineStyle: { width: 2.5, color: '#1e3a5f' },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(30,58,95,0.25)' },
          { offset: 1, color: 'rgba(30,58,95,0.02)' },
        ]),
      },
    }],
  } : null;

  const revenueChartOptions = revenue?.monthly?.length > 0 ? {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        let html = `<strong>${params[0].name}</strong><br/>`;
        params.forEach(p => {
          html += `${p.marker} ${p.seriesName}: ${p.seriesName === 'ADR' ? '₹' + p.value?.toLocaleString('en-IN') : p.seriesName === 'Revenue' ? '₹' + p.value?.toLocaleString('en-IN') : p.value}<br/>`;
        });
        return html;
      },
    },
    legend: { top: 0, textStyle: { fontSize: 11, color: '#64748b' } },
    grid: { left: 12, right: 12, top: 36, bottom: 24, containLabel: true },
    xAxis: {
      type: 'category',
      data: revenue.monthly.map(m => formatMonth(m.month)),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 10, color: '#94a3b8' },
    },
    yAxis: [
      {
        type: 'value', name: 'Revenue',
        axisLine: { show: false }, axisTick: { show: false },
        splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } },
        axisLabel: { fontSize: 10, color: '#94a3b8', formatter: (v) => `₹${(v / 1000).toFixed(0)}k` },
      },
      {
        type: 'value', name: 'Bookings',
        axisLine: { show: false }, axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { fontSize: 10, color: '#94a3b8' },
      },
    ],
    series: [
      {
        name: 'Revenue', type: 'bar', yAxisIndex: 0,
        data: revenue.monthly.map(m => m.revenue),
        barWidth: '40%',
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#1e3a5f' }, { offset: 1, color: '#2d5a8e' },
          ]),
        },
      },
      {
        name: 'Bookings', type: 'line', yAxisIndex: 1, smooth: true,
        data: revenue.monthly.map(m => m.bookings),
        lineStyle: { width: 2, color: '#e8913a' },
        itemStyle: { color: '#e8913a' },
        symbol: 'circle', symbolSize: 6,
      },
    ],
  } : null;

  const agentVolumeOptions = topAgentsVolume.length > 0 ? {
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const p = params[0];
        const a = topAgentsVolume[p.dataIndex];
        return `<strong>${a.agent_name}</strong><br/>Bookings: ${a.total_bookings}<br/>Revenue: ₹${a.total_revenue.toLocaleString('en-IN')}<br/>Cancel rate: ${a.cancel_rate}%`;
      },
    },
    grid: { left: 12, right: 24, top: 8, bottom: 8, containLabel: true },
    xAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } }, axisLabel: { fontSize: 10, color: '#94a3b8' } },
    yAxis: {
      type: 'category',
      data: topAgentsVolume.map(a => a.agent_name.length > 18 ? a.agent_name.slice(0, 18) + '…' : a.agent_name).reverse(),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#334155' },
    },
    series: [{
      type: 'bar', barWidth: '55%',
      data: topAgentsVolume.map(a => a.total_bookings).reverse(),
      itemStyle: {
        borderRadius: [0, 4, 4, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#1e3a5f' }, { offset: 1, color: '#2d5a8e' },
        ]),
      },
    }],
  } : null;

  const agentRevenueOptions = topAgentsRevenue.length > 0 ? {
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (params) => {
        const p = params[0];
        const a = topAgentsRevenue[p.dataIndex];
        return `<strong>${a.agent_name}</strong><br/>Revenue: ₹${a.total_revenue.toLocaleString('en-IN')}<br/>Bookings: ${a.total_bookings}<br/>Room nights: ${a.total_room_nights}`;
      },
    },
    grid: { left: 12, right: 24, top: 8, bottom: 8, containLabel: true },
    xAxis: {
      type: 'value', axisLine: { show: false }, axisTick: { show: false },
      splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } },
      axisLabel: { fontSize: 10, color: '#94a3b8', formatter: (v) => `₹${(v / 1000).toFixed(0)}k` },
    },
    yAxis: {
      type: 'category',
      data: topAgentsRevenue.map(a => a.agent_name.length > 18 ? a.agent_name.slice(0, 18) + '…' : a.agent_name).reverse(),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#334155' },
    },
    series: [{
      type: 'bar', barWidth: '55%',
      data: topAgentsRevenue.map(a => a.total_revenue).reverse(),
      itemStyle: {
        borderRadius: [0, 4, 4, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#059669' }, { offset: 1, color: '#34d399' },
        ]),
      },
    }],
  } : null;

  const roomPerfOptions = roomPerf.length > 0 ? {
    tooltip: { trigger: 'item', formatter: '{b}: ₹{c} ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11, color: '#64748b' } },
    series: [{
      type: 'pie', radius: ['40%', '70%'], center: ['50%', '45%'],
      avoidLabelOverlap: true,
      padAngle: 2,
      itemStyle: { borderRadius: 6 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
      data: roomPerf.map((rt, i) => ({
        value: rt.revenue,
        name: rt.name,
        itemStyle: {
          color: ['#1e3a5f', '#e8913a', '#059669', '#7c3aed', '#dc2626', '#0891b2'][i % 6],
        },
      })),
    }],
  } : null;

  if (loading) return <LoadingSpinner size="lg" />;

  // Summary stats
  const totalRev = revenue?.monthly?.reduce((s, m) => s + m.revenue, 0) || 0;
  const totalBookings = revenue?.monthly?.reduce((s, m) => s + m.bookings, 0) || 0;
  const totalRoomNights = revenue?.monthly?.reduce((s, m) => s + m.room_nights, 0) || 0;
  const avgOcc = occupancy.length > 0
    ? Math.round(occupancy.reduce((s, d) => s + d.occupancy_percent, 0) / occupancy.length)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Reports & Analytics</h1>
          <p className="text-sm text-[var(--text-secondary)]">Track performance, revenue, and agent activity</p>
        </div>
        <div className="flex items-center bg-[var(--surface-alt)] rounded-lg p-1 text-sm">
          {['7d', '30d', '90d', '6m'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-md font-medium transition-all ${
                period === p ? 'bg-white text-[var(--text)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {p === '6m' ? '6 months' : p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: `₹${totalRev.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'from-emerald-500 to-emerald-600' },
          { label: 'Bookings', value: totalBookings, icon: BarChart3, color: 'from-blue-500 to-blue-600' },
          { label: 'Avg Occupancy', value: `${avgOcc}%`, icon: BedDouble, color: 'from-[var(--primary)] to-[var(--primary-light)]' },
          { label: 'Room Nights', value: totalRoomNights.toLocaleString('en-IN'), icon: Calendar, color: 'from-violet-500 to-purple-600' },
        ].map(kpi => (
          <div key={kpi.label} className="bg-white rounded-xl border border-[var(--border)] p-5">
            <div className={`h-9 w-9 rounded-lg bg-gradient-to-br ${kpi.color} flex items-center justify-center mb-3`}>
              <kpi.icon size={18} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-[var(--text)]">{kpi.value}</p>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Occupancy Trend */}
      <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h3 className="text-sm font-semibold text-[var(--text)]">Occupancy Trend</h3>
          <p className="text-xs text-[var(--text-secondary)]">Daily room occupancy percentage</p>
        </div>
        {occupancyChartOptions ? (
          <Chart options={occupancyChartOptions} height="280px" className="px-2" />
        ) : (
          <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-secondary)]">No occupancy data</div>
        )}
      </div>

      {/* Revenue */}
      <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h3 className="text-sm font-semibold text-[var(--text)]">Revenue & Bookings</h3>
          <p className="text-xs text-[var(--text-secondary)]">Monthly revenue with booking count overlay</p>
        </div>
        {revenueChartOptions ? (
          <Chart options={revenueChartOptions} height="320px" className="px-2" />
        ) : (
          <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-secondary)]">No revenue data yet</div>
        )}
      </div>

      {/* Top Agents — Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
              <Users size={16} className="text-[var(--primary)]" /> Top Agents by Volume
            </h3>
          </div>
          {agentVolumeOptions ? (
            <Chart options={agentVolumeOptions} height={`${Math.max(200, topAgentsVolume.length * 36)}px`} className="px-2 py-2" />
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-secondary)]">No agent data</div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> Top Agents by Revenue
            </h3>
          </div>
          {agentRevenueOptions ? (
            <Chart options={agentRevenueOptions} height={`${Math.max(200, topAgentsRevenue.length * 36)}px`} className="px-2 py-2" />
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-secondary)]">No agent data</div>
          )}
        </div>
      </div>

      {/* Agent Detail Table */}
      {topAgentsRevenue.length > 0 && (
        <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text)]">Agent Performance Detail</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[var(--surface-alt)]">
                  {['Agent', 'Bookings', 'Revenue', 'Room Nights', 'ADR', 'Cancel Rate', 'Avg Lead Time'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {topAgentsRevenue.map((a, i) => (
                  <tr key={a.agent_id} className="hover:bg-[var(--surface-alt)]/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-[var(--primary)]/10 flex items-center justify-center text-xs font-bold text-[var(--primary)]">
                          {i + 1}
                        </div>
                        <div>
                          <p className="font-medium text-[var(--text)]">{a.agent_name}</p>
                          <p className="text-xs text-[var(--text-secondary)]">{a.agent_email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">{a.total_bookings}</td>
                    <td className="px-4 py-3 font-medium">₹{a.total_revenue.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">{a.total_room_nights}</td>
                    <td className="px-4 py-3">₹{a.total_room_nights > 0 ? Math.round(a.total_revenue / a.total_room_nights).toLocaleString('en-IN') : 0}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        a.cancel_rate > 30 ? 'bg-red-50 text-red-700'
                        : a.cancel_rate > 15 ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {a.cancel_rate}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{a.avg_lead_time}d</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Room Type Performance + Cancellations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Room Type Revenue Pie */}
        <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
              <BedDouble size={16} className="text-violet-600" /> Revenue by Room Type
            </h3>
          </div>
          {roomPerfOptions ? (
            <Chart options={roomPerfOptions} height="300px" />
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-secondary)]">No room data</div>
          )}
          {roomPerf.length > 0 && (
            <div className="px-5 pb-4 space-y-2">
              {roomPerf.map(rt => (
                <div key={rt.room_type_id} className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{rt.name}</span>
                  <span className="font-medium text-[var(--text)]">
                    ADR ₹{rt.adr.toLocaleString('en-IN')} · {rt.active_bookings} bookings
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cancellations */}
        <div className="bg-white rounded-xl border border-[var(--border)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
              <XCircle size={16} className="text-red-500" /> Cancellation Tracking
            </h3>
          </div>
          {cancellations ? (
            <div className="p-5 space-y-5">
              {/* Overall */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[var(--surface-alt)] rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-[var(--text)]">{cancellations.overall.cancel_rate}%</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Cancel Rate</p>
                </div>
                <div className="bg-[var(--surface-alt)] rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-[var(--text)]">{cancellations.overall.cancelled}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Cancelled</p>
                </div>
                <div className="bg-[var(--surface-alt)] rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-red-600">₹{cancellations.overall.lost_revenue.toLocaleString('en-IN')}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Lost Revenue</p>
                </div>
              </div>

              {/* By agent */}
              {cancellations.by_agent.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-2">By Agent</p>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto">
                    {cancellations.by_agent.filter(a => a.cancelled > 0).map(a => (
                      <div key={a.agent_name} className="flex items-center justify-between py-1.5">
                        <div>
                          <p className="text-xs font-medium text-[var(--text)]">{a.agent_name}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {a.cancelled} of {a.total} bookings · ₹{a.lost_revenue.toLocaleString('en-IN')} lost
                          </p>
                        </div>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                          a.cancel_rate > 30 ? 'bg-red-50 text-red-700'
                          : a.cancel_rate > 15 ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {a.cancel_rate}%
                        </span>
                      </div>
                    ))}
                    {cancellations.by_agent.filter(a => a.cancelled > 0).length === 0 && (
                      <p className="text-xs text-[var(--text-secondary)] py-4 text-center">No cancellations recorded</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-[var(--text-secondary)]">No data</div>
          )}
        </div>
      </div>
    </div>
  );
}
