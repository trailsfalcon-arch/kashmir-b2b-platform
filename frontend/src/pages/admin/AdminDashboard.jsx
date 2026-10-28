import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats } from '../../api/admin';
import PageHeader from '../../components/PageHeader';
import {
  Users, Building2, Calendar, IndianRupee, Clock, CheckCircle2,
  AlertTriangle, ArrowRight, Shield, MapPin, TrendingUp,
} from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const { data } = await getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard stats', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  const StatCard = ({ icon: Icon, label, value, color, sub, onClick }) => (
    <div
      onClick={onClick}
      style={{
        background: '#fff',
        borderRadius: '12px',
        padding: '24px',
        border: '1px solid #e8e1d5',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => onClick && (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)')}
      onMouseLeave={(e) => onClick && (e.currentTarget.style.boxShadow = 'none')}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <div style={{
          width: '42px', height: '42px', borderRadius: '10px',
          background: color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={20} color={color} />
        </div>
        <span style={{ color: '#6e675f', fontSize: '14px', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ fontSize: '32px', fontWeight: 700, color: '#0a1d37', marginBottom: '4px' }}>{value}</div>
      {sub && <div style={{ fontSize: '13px', color: '#9e9488' }}>{sub}</div>}
      {onClick && (
        <ArrowRight size={16} color="#e2d8c8" style={{ position: 'absolute', top: '24px', right: '24px' }} />
      )}
    </div>
  );

  return (
    <div>
      <PageHeader
        className="mb-6"
        eyebrow="Platform"
        title="Platform Dashboard"
        description="Overview of your B2B travel platform"
      />

      {/* Agent Stats */}
      <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#4a443e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Users size={18} /> Agent Overview
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatCard
          icon={Users} label="Total Agents" color="#466897"
          value={stats?.agents?.total || 0}
          onClick={() => navigate('/admin/agents')}
        />
        <StatCard
          icon={AlertTriangle} label="Pending Approval" color="#d9a22c"
          value={stats?.agents?.pending || 0}
          sub={stats?.agents?.pending > 0 ? 'Needs attention' : 'All clear'}
          onClick={() => navigate('/admin/agents?status=pending')}
        />
        <StatCard
          icon={MapPin} label="Local DMC" color="#3a8563"
          value={stats?.agents?.local_dmc || 0}
          sub="Better rates tier"
        />
        <StatCard
          icon={TrendingUp} label="Outbound" color="#466897"
          value={stats?.agents?.outbound || 0}
          sub="Standard B2B tier"
        />
      </div>

      {/* Hotel Stats */}
      <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#4a443e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Building2 size={18} /> Hotel Overview
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatCard
          icon={Building2} label="Total Hotels" color="#466897"
          value={stats?.hotels?.total || 0}
          onClick={() => navigate('/admin/hotels')}
        />
        <StatCard
          icon={CheckCircle2} label="Active Hotels" color="#3a8563"
          value={stats?.hotels?.active || 0}
        />
      </div>

      {/* Booking Stats */}
      <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#4a443e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Calendar size={18} /> Booking Overview
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatCard
          icon={Calendar} label="Total Bookings" color="#466897"
          value={stats?.bookings?.total || 0}
        />
        <StatCard
          icon={CheckCircle2} label="Confirmed" color="#3a8563"
          value={stats?.bookings?.confirmed || 0}
        />
        <StatCard
          icon={IndianRupee} label="Total Revenue" color="#d9a22c"
          value={`₹${(stats?.bookings?.total_revenue || 0).toLocaleString('en-IN')}`}
        />
      </div>

      {/* Quick Actions */}
      {stats?.agents?.pending > 0 && (
        <div style={{
          background: '#fef9ec', border: '1px solid #e4bd76', borderRadius: '12px',
          padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertTriangle size={20} color="#d97706" />
            <div>
              <div style={{ fontWeight: 600, color: '#9a5b07' }}>
                {stats.agents.pending} agent{stats.agents.pending > 1 ? 's' : ''} waiting for approval
              </div>
              <div style={{ fontSize: '13px', color: '#a16207' }}>
                Review and approve to let them start booking
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate('/admin/agents?status=pending')}
            style={{
              background: '#d97706', color: '#fff', border: 'none', borderRadius: '8px',
              padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px',
            }}
          >
            Review Now
          </button>
        </div>
      )}
    </div>
  );
}
