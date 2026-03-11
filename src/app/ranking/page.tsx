'use client';

import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

interface CriteriaItem {
    id: number;
    nvlCode: string;
    nvlName: string;
    enabled: boolean;
    weight: number;
    minValue: number;
    maxValue: number;
}

// Default criteria from KPI_2026
const defaultCriteria: CriteriaItem[] = [
    { id: 1, nvlCode: 'ELEC', nvlName: 'Electricity', enabled: true, weight: 0.15, minValue: 50, maxValue: 150 },
    { id: 2, nvlCode: 'WATER', nvlName: 'Water', enabled: true, weight: 0.15, minValue: 2, maxValue: 6 },
    { id: 3, nvlCode: 'STEAM', nvlName: 'Steam', enabled: true, weight: 0.15, minValue: 0.18, maxValue: 0.4 },
    { id: 4, nvlCode: 'SBC_001', nvlName: 'Malt', enabled: true, weight: 0.15, minValue: 103, maxValue: 110 },
    { id: 5, nvlCode: 'HOP', nvlName: 'Extract Hop', enabled: true, weight: 0.10, minValue: 0.02, maxValue: 0.038 },
    { id: 6, nvlCode: 'SBC_009', nvlName: 'Rice (Gạo)', enabled: true, weight: 0.10, minValue: 34, maxValue: 39 },
    { id: 7, nvlCode: 'SBC_019', nvlName: 'Enzym', enabled: false, weight: 0, minValue: 0.004, maxValue: 0.01 },
    { id: 8, nvlCode: 'SBC_006', nvlName: 'Filter Aid', enabled: true, weight: 0.05, minValue: 0.5, maxValue: 1.5 },
    { id: 9, nvlCode: 'CANS', nvlName: 'Empty Cans', enabled: true, weight: 0.05, minValue: 3031, maxValue: 3037 },
    { id: 10, nvlCode: 'CAPS', nvlName: 'Crown Caps', enabled: true, weight: 0.05, minValue: 0.0005, maxValue: 0.005 },
    { id: 11, nvlCode: 'SBC_017', nvlName: 'Silicagel', enabled: false, weight: 0, minValue: 0.02, maxValue: 0.12 },
    { id: 12, nvlCode: 'SBC_018', nvlName: 'PVPP', enabled: true, weight: 0.05, minValue: 0.0005, maxValue: 0.003 },
];

export default function RankingPage() {
    const [criteria, setCriteria] = useState<CriteriaItem[]>(defaultCriteria);
    const [configName, setConfigName] = useState('KPI 2026 Default');

    const [filters, setFilters] = useState({
        year: '2026', month: 'all', brewery: 'all', materialType: 'all', material: 'all',
    });

    const handleFilterChange = (key: string, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const totalWeight = criteria.filter(c => c.enabled).reduce((sum, c) => sum + c.weight, 0);

    const toggleCriteria = (id: number) => {
        setCriteria(prev => prev.map(c =>
            c.id === id ? { ...c, enabled: !c.enabled, weight: !c.enabled ? 0.05 : 0 } : c
        ));
    };

    const updateCriteria = (id: number, field: keyof CriteriaItem, value: number) => {
        setCriteria(prev => prev.map(c =>
            c.id === id ? { ...c, [field]: value } : c
        ));
    };

    return (
        <div className="app-layout">
            <Sidebar
                filters={filters}
                onFilterChange={handleFilterChange}
                breweries={[]}
                materials={[]}
            />

            <div className="main-content">
                <Header metrics={[]} />

                <div style={{ padding: 'var(--spacing-lg)', maxWidth: '900px' }}>
                    <h2 style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--sabeco-red)' }}>
                        🏆 Cấu Hình Ranking
                    </h2>

                    {/* Config Name */}
                    <div className="chart-card" style={{ marginBottom: 'var(--spacing-md)' }}>
                        <div className="chart-card-title">Tên cấu hình</div>
                        <input
                            type="text"
                            value={configName}
                            onChange={(e) => setConfigName(e.target.value)}
                            style={{
                                width: '100%',
                                padding: 'var(--spacing-sm)',
                                border: '1px solid var(--sabeco-border)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: 'var(--font-size-md)',
                            }}
                        />
                    </div>

                    {/* Criteria Table */}
                    <div className="chart-card">
                        <div className="chart-card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>Chọn NVL & Hệ số</span>
                            <span style={{
                                color: Math.abs(totalWeight - 1.0) < 0.001 ? 'var(--sabeco-green)' : 'var(--sabeco-red-alert)',
                                fontSize: 'var(--font-size-md)',
                            }}>
                                Tổng hệ số: {totalWeight.toFixed(2)} {Math.abs(totalWeight - 1.0) < 0.001 ? '✅' : '⚠️'}
                            </span>
                        </div>

                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '40px' }}>☑</th>
                                    <th>NVL Code</th>
                                    <th>Tên NVL</th>
                                    <th style={{ width: '80px' }}>Hệ số</th>
                                    <th style={{ width: '100px' }}>Min</th>
                                    <th style={{ width: '100px' }}>Max</th>
                                </tr>
                            </thead>
                            <tbody>
                                {criteria.map((c) => (
                                    <tr key={c.id} style={{ opacity: c.enabled ? 1 : 0.5 }}>
                                        <td>
                                            <input
                                                type="checkbox"
                                                checked={c.enabled}
                                                onChange={() => toggleCriteria(c.id)}
                                                style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                                            />
                                        </td>
                                        <td style={{ fontFamily: 'monospace', fontSize: 'var(--font-size-xs)' }}>{c.nvlCode}</td>
                                        <td>{c.nvlName}</td>
                                        <td>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                max="1"
                                                value={c.weight}
                                                disabled={!c.enabled}
                                                onChange={(e) => updateCriteria(c.id, 'weight', parseFloat(e.target.value) || 0)}
                                                style={{
                                                    width: '100%',
                                                    padding: '4px',
                                                    border: '1px solid var(--sabeco-border)',
                                                    borderRadius: 'var(--radius-sm)',
                                                    textAlign: 'center',
                                                }}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                step="0.001"
                                                value={c.minValue}
                                                disabled={!c.enabled}
                                                onChange={(e) => updateCriteria(c.id, 'minValue', parseFloat(e.target.value) || 0)}
                                                style={{
                                                    width: '100%',
                                                    padding: '4px',
                                                    border: '1px solid var(--sabeco-border)',
                                                    borderRadius: 'var(--radius-sm)',
                                                    textAlign: 'center',
                                                }}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                step="0.001"
                                                value={c.maxValue}
                                                disabled={!c.enabled}
                                                onChange={(e) => updateCriteria(c.id, 'maxValue', parseFloat(e.target.value) || 0)}
                                                style={{
                                                    width: '100%',
                                                    padding: '4px',
                                                    border: '1px solid var(--sabeco-border)',
                                                    borderRadius: 'var(--radius-sm)',
                                                    textAlign: 'center',
                                                }}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div style={{ padding: 'var(--spacing-md)', display: 'flex', gap: 'var(--spacing-sm)' }}>
                            <button
                                className="toggle-btn active"
                                disabled={Math.abs(totalWeight - 1.0) >= 0.001}
                                style={{ opacity: Math.abs(totalWeight - 1.0) < 0.001 ? 1 : 0.5 }}
                            >
                                💾 Lưu cấu hình
                            </button>
                            <button className="toggle-btn">
                                🔄 Reset về mặc định
                            </button>
                            <button
                                className="notes-btn"
                                disabled={Math.abs(totalWeight - 1.0) >= 0.001}
                                style={{ opacity: Math.abs(totalWeight - 1.0) < 0.001 ? 1 : 0.5 }}
                            >
                                🏆 Tính Ranking
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
