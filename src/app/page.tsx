'use client';

import { useState, useEffect, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

interface UsageData {
  brewery_id: string;
  nvl_code: string;
  nvl_name: string;
  source: string;
  usage_per_1000l: number;
  cost_per_1000l: number;
  total_volume: number;
}

interface RankingData {
  brewery_id: string;
  total_score: number;
  rank: number;
}

interface DashboardData {
  hasData: boolean;
  usage: UsageData[];
  metrics: {
    avgUsagePer1000L: number;
    avgCostPer1000L: number;
    breweryCount: number;
    materialCount: number;
  } | null;
  ranking: RankingData[];
  breweries: string[];
  materials: string[];
}

// Color palette inspired by SABECO design
const CHART_COLORS = [
  '#8B1A1A', '#C4A35A', '#D4523E', '#2D5016', '#1B4F72',
  '#6C3483', '#CA6F1E', '#1ABC9C', '#E74C3C', '#3498DB',
  '#27AE60', '#F39C12', '#8E44AD', '#2C3E50', '#E67E22',
  '#16A085', '#C0392B', '#2980B9', '#D35400', '#7D3C98',
];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);

  const [filters, setFilters] = useState({
    year: '2026', month: 'all', brewery: 'all', materialType: 'all', material: 'all',
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      year: filters.year,
      ...(filters.month !== 'all' && { month: filters.month }),
      ...(filters.brewery !== 'all' && { brewery: filters.brewery }),
      ...(filters.material !== 'all' && { material: filters.material }),
    });
    const res = await fetch(`/api/dashboard?${params}`);
    const result = await res.json();
    setData(result);
    setLoading(false);
  }, [filters]);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const handleCalculateAll = async () => {
    if (!data?.hasData) return;
    setCalculating(true);
    // Get all uploads
    const res = await fetch('/api/calculate');
    const { uploads } = await res.json();

    for (const upload of uploads) {
      await fetch('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId: upload.id }),
      });
    }
    setCalculating(false);
    fetchDashboard();
  };

  // ============ Chart Data Preparation ============

  // Usage by material (aggregated across breweries)
  const getUsageByMaterialChart = () => {
    if (!data?.usage?.length) return null;
    const materialMap = new Map<string, { total: number; count: number; name: string }>();
    for (const u of data.usage) {
      const existing = materialMap.get(u.nvl_code);
      if (existing) {
        existing.total += u.usage_per_1000l;
        existing.count += 1;
      } else {
        materialMap.set(u.nvl_code, { total: u.usage_per_1000l, count: 1, name: u.nvl_name });
      }
    }
    const entries = [...materialMap.entries()]
      .map(([code, val]) => ({ code, name: val.name, avg: val.total / val.count }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 15);

    return {
      labels: entries.map(e => e.name?.substring(0, 20) || e.code),
      datasets: [{
        label: 'Avg Usage/1000L',
        data: entries.map(e => Math.round(e.avg * 100) / 100),
        backgroundColor: entries.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]),
        borderRadius: 4,
      }],
    };
  };

  // Usage by brewery for a specific material (or top material)
  const getUsageByBreweryChart = () => {
    if (!data?.usage?.length) return null;
    const filtered = filters.material !== 'all'
      ? data.usage.filter(u => u.nvl_code === filters.material)
      : data.usage;

    // Group by brewery
    const breweryMap = new Map<string, number>();
    for (const u of filtered) {
      breweryMap.set(u.brewery_id, (breweryMap.get(u.brewery_id) || 0) + u.usage_per_1000l);
    }
    const entries = [...breweryMap.entries()]
      .sort((a, b) => a[1] - b[1])
      .slice(0, 20);

    return {
      labels: entries.map(e => e[0]),
      datasets: [{
        label: filters.material !== 'all' ? `${filters.material} Usage` : 'Total Usage/1000L',
        data: entries.map(e => Math.round(e[1] * 100) / 100),
        backgroundColor: '#8B1A1A',
        borderRadius: 4,
      }],
    };
  };

  // Ranking chart
  const getRankingChart = () => {
    if (!data?.ranking?.length) return null;
    const sorted = [...data.ranking].sort((a, b) => a.rank - b.rank).slice(0, 15);
    return {
      labels: sorted.map(r => r.brewery_id),
      datasets: [{
        label: 'KPI Score',
        data: sorted.map(r => Math.round(r.total_score * 100) / 100),
        backgroundColor: sorted.map((_, i) => {
          if (i < 3) return '#2D5016';
          if (i < 10) return '#C4A35A';
          return '#D4523E';
        }),
        borderRadius: 4,
      }],
    };
  };

  // Material distribution (donut)
  const getMaterialDistribution = () => {
    if (!data?.usage?.length) return null;
    const sourceMap = new Map<string, number>();
    for (const u of data.usage) {
      sourceMap.set(u.source, (sourceMap.get(u.source) || 0) + 1);
    }
    return {
      labels: [...sourceMap.keys()].map(s => s === 'nvl' ? 'NVL' : 'Năng lượng'),
      datasets: [{
        data: [...sourceMap.values()],
        backgroundColor: ['#8B1A1A', '#C4A35A'],
        borderWidth: 2,
        borderColor: '#fff',
      }],
    };
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { maxRotation: 45, minRotation: 45, font: { size: 10 } } },
      y: { beginAtZero: true },
    },
  };

  const horizontalBarOptions = {
    ...barOptions,
    indexAxis: 'y' as const,
    scales: {
      x: { beginAtZero: true },
      y: { ticks: { font: { size: 10 } } },
    },
  };

  const metrics = data?.metrics ? [
    { label: 'Nhà máy', value: data.metrics.breweryCount },
    { label: 'Loại NVL', value: data.metrics.materialCount },
    { label: 'Avg ĐM/1000L', value: data.metrics.avgUsagePer1000L.toFixed(2) },
    { label: 'Avg CP/1000L', value: data.metrics.avgCostPer1000L.toLocaleString() + ' đ' },
  ] : [];

  return (
    <div className="app-layout">
      <Sidebar
        filters={filters}
        onFilterChange={handleFilterChange}
        breweries={data?.breweries || []}
        materials={data?.materials || []}
      />

      <div className="main-content">
        <Header metrics={metrics} />

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: '24px' }}>⏳</p>
            <p>Đang tải dữ liệu...</p>
          </div>
        ) : !data?.hasData ? (
          <div style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: '48px', marginBottom: 'var(--spacing-md)' }}>📊</p>
            <h2 style={{ color: 'var(--sabeco-red)', marginBottom: 'var(--spacing-sm)' }}>
              Chưa có dữ liệu
            </h2>
            <p style={{ color: 'var(--sabeco-text-light)' }}>
              Vào <strong>Upload Data</strong> để tải file DM_nguyenvatlieu hoặc DM_nangluong
            </p>
          </div>
        ) : (
          <>
            {/* Action Bar */}
            <div className="action-bar" style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-lg)', flexWrap: 'wrap' }}>
              <button
                className="toggle-btn active"
                onClick={handleCalculateAll}
                disabled={calculating}
              >
                {calculating ? '⏳ Đang tính...' : '🔄 Tính KPI'}
              </button>
              <span style={{ color: 'var(--sabeco-text-light)', fontSize: 'var(--font-size-sm)', alignSelf: 'center' }}>
                {data.usage.length} bản ghi usage | {data.ranking.length} nhà máy đã xếp hạng
              </span>
            </div>

            {/* Charts Grid */}
            <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-lg)' }}>

              {/* Chart 1: Usage by Material */}
              <div className="chart-card">
                <div className="chart-card-title">📦 Định Mức TB Theo NVL (Top 15)</div>
                <div style={{ padding: 'var(--spacing-md)', height: '350px' }}>
                  {getUsageByMaterialChart() ? (
                    <Bar data={getUsageByMaterialChart()!} options={barOptions} />
                  ) : (
                    <p style={{ textAlign: 'center', color: 'var(--sabeco-text-light)' }}>Chưa có dữ liệu usage</p>
                  )}
                </div>
              </div>

              {/* Chart 2: Usage by Brewery */}
              <div className="chart-card">
                <div className="chart-card-title">🏭 Định Mức Theo Nhà Máy</div>
                <div style={{ padding: 'var(--spacing-md)', height: '350px' }}>
                  {getUsageByBreweryChart() ? (
                    <Bar data={getUsageByBreweryChart()!} options={horizontalBarOptions} />
                  ) : (
                    <p style={{ textAlign: 'center', color: 'var(--sabeco-text-light)' }}>Chưa có dữ liệu</p>
                  )}
                </div>
              </div>

              {/* Chart 3: KPI Ranking */}
              <div className="chart-card">
                <div className="chart-card-title">🏆 Xếp Hạng KPI (Top 15)</div>
                <div style={{ padding: 'var(--spacing-md)', height: '350px' }}>
                  {getRankingChart() ? (
                    <Bar data={getRankingChart()!} options={horizontalBarOptions} />
                  ) : (
                    <p style={{ textAlign: 'center', color: 'var(--sabeco-text-light)' }}>Bấm &quot;Tính KPI&quot; để xem xếp hạng</p>
                  )}
                </div>
              </div>

              {/* Chart 4: Distribution */}
              <div className="chart-card">
                <div className="chart-card-title">📊 Phân Bổ Dữ Liệu</div>
                <div style={{ padding: 'var(--spacing-md)', height: '350px', display: 'flex', justifyContent: 'center' }}>
                  {getMaterialDistribution() ? (
                    <Doughnut
                      data={getMaterialDistribution()!}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'bottom' } },
                      }}
                    />
                  ) : (
                    <p style={{ textAlign: 'center', color: 'var(--sabeco-text-light)' }}>Chưa có dữ liệu</p>
                  )}
                </div>
              </div>
            </div>

            {/* Ranking Table */}
            {data.ranking.length > 0 && (
              <div className="chart-card" style={{ marginTop: 'var(--spacing-lg)' }}>
                <div className="chart-card-title">🏆 Bảng Xếp Hạng KPI</div>
                <div style={{ padding: 'var(--spacing-md)', overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: '60px' }}>Hạng</th>
                        <th>Nhà máy</th>
                        <th style={{ width: '120px' }}>Tổng điểm</th>
                        <th style={{ width: '100px' }}>Đánh giá</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...data.ranking].sort((a, b) => a.rank - b.rank).map((r) => (
                        <tr key={r.brewery_id}>
                          <td style={{
                            fontWeight: 700,
                            color: r.rank <= 3 ? 'var(--sabeco-green)' : r.rank <= 10 ? 'var(--sabeco-gold)' : 'var(--sabeco-red)',
                            fontSize: r.rank <= 3 ? '18px' : '14px',
                          }}>
                            {r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : `#${r.rank}`}
                          </td>
                          <td style={{ fontWeight: 600 }}>{r.brewery_id}</td>
                          <td style={{ fontWeight: 700 }}>{(Math.round(r.total_score * 100) / 100).toFixed(2)}</td>
                          <td>
                            {r.total_score >= 80 ? (
                              <span className="badge badge-success">Xuất sắc</span>
                            ) : r.total_score >= 60 ? (
                              <span className="badge badge-warning">Khá</span>
                            ) : (
                              <span className="badge" style={{ background: 'var(--sabeco-red)', color: '#fff' }}>Cần cải thiện</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
