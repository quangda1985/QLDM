'use client';

import { useState, useEffect, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

interface BeerType {
    beer_code: string;
    beer_name: string;
    plato: number;
}

export default function SettingsPage() {
    const [beerTypes, setBeerTypes] = useState<BeerType[]>([]);
    const [lagerPlato, setLagerPlato] = useState(10.3);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const [filters, setFilters] = useState({
        year: '2026', month: 'all', brewery: 'all', materialType: 'all', material: 'all',
    });

    const handleFilterChange = (key: string, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const fetchBeerTypes = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/api/beer-types');
        const data = await res.json();
        setBeerTypes(data.beerTypes || []);
        setLagerPlato(data.lagerPlato || 10.3);
        setLoading(false);
    }, []);

    useEffect(() => { fetchBeerTypes(); }, [fetchBeerTypes]);

    const handlePopulate = async () => {
        setMessage('');
        const res = await fetch('/api/beer-types', { method: 'PUT' });
        const data = await res.json();
        if (data.success) {
            setMessage(`✅ Đã populate ${data.populated} loại bia`);
            fetchBeerTypes();
        } else {
            setMessage(`❌ ${data.error}`);
        }
    };

    const handlePlatoChange = (index: number, value: string) => {
        const updated = [...beerTypes];
        updated[index] = { ...updated[index], plato: parseFloat(value) || 0 };
        setBeerTypes(updated);
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage('');
        const res = await fetch('/api/beer-types', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                lagerPlato,
                beerTypes: beerTypes.map((bt) => ({
                    beerCode: bt.beer_code,
                    beerName: bt.beer_name,
                    plato: bt.plato,
                })),
            }),
        });
        const data = await res.json();
        setSaving(false);
        if (data.success) {
            setMessage(`✅ Đã lưu ${data.count} loại bia`);
        } else {
            setMessage(`❌ ${data.error}`);
        }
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

                <div className="upload-container">
                    <h2 style={{ marginBottom: 'var(--spacing-sm)', color: 'var(--sabeco-red)' }}>
                        ⚙️ Cài Đặt Hệ Số Quy Đổi Lager
                    </h2>
                    <p style={{ color: 'var(--sabeco-text-light)', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-sm)' }}>
                        Nhập độ Plato cho từng loại bia. Sản lượng sẽ được quy đổi ra Lager theo công thức:
                        <strong> V<sub>lager</sub> = V<sub>bia</sub> × (Plato<sub>bia</sub> / Plato<sub>lager</sub>)</strong>
                    </p>

                    {/* Lager Plato Setting */}
                    <div className="chart-card" style={{ marginBottom: 'var(--spacing-lg)', padding: 'var(--spacing-md)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                            <strong style={{ color: 'var(--sabeco-red)' }}>🍺 Plato Lager (tham chiếu):</strong>
                            <input
                                type="number"
                                step="0.1"
                                value={lagerPlato}
                                onChange={(e) => setLagerPlato(parseFloat(e.target.value) || 10.3)}
                                style={{
                                    width: '100px',
                                    padding: '6px 12px',
                                    border: '2px solid var(--sabeco-gold)',
                                    borderRadius: 'var(--radius-sm)',
                                    textAlign: 'center',
                                    fontSize: '16px',
                                    fontWeight: 700,
                                }}
                            />
                            <span style={{ color: 'var(--sabeco-text-light)', fontSize: 'var(--font-size-sm)' }}>
                                Giá trị mặc định: 10.3
                            </span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-lg)' }}>
                        <button className="toggle-btn active" onClick={handlePopulate}>
                            🔄 Populate từ Data
                        </button>
                        <button className="toggle-btn active" onClick={handleSave} disabled={saving}>
                            {saving ? '⏳ Đang lưu...' : '💾 Lưu Plato'}
                        </button>
                    </div>

                    {message && (
                        <p style={{ marginBottom: 'var(--spacing-md)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                            {message}
                        </p>
                    )}

                    {loading ? (
                        <p>⏳ Đang load...</p>
                    ) : beerTypes.length === 0 ? (
                        <div className="chart-card" style={{ textAlign: 'center', padding: 'var(--spacing-2xl)' }}>
                            <p>Chưa có loại bia nào. Bấm <strong>&quot;🔄 Populate từ Data&quot;</strong> để load từ dữ liệu đã upload.</p>
                        </div>
                    ) : (
                        <div className="chart-card">
                            <div className="chart-card-title">
                                🍺 Bảng Hệ Số Plato ({beerTypes.length} loại bia)
                            </div>
                            <div style={{ padding: 'var(--spacing-md)', overflowX: 'auto' }}>
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '50px' }}>#</th>
                                            <th style={{ width: '120px' }}>Mã bia</th>
                                            <th>Tên bia</th>
                                            <th style={{ width: '120px' }}>Plato</th>
                                            <th style={{ width: '120px' }}>Hệ số QĐ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {beerTypes.map((bt, idx) => (
                                            <tr key={bt.beer_code}>
                                                <td style={{ color: 'var(--sabeco-text-light)' }}>{idx + 1}</td>
                                                <td style={{ fontWeight: 600 }}>{bt.beer_code}</td>
                                                <td>{bt.beer_name}</td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        value={bt.plato}
                                                        onChange={(e) => handlePlatoChange(idx, e.target.value)}
                                                        style={{
                                                            width: '80px',
                                                            padding: '4px 8px',
                                                            border: '1px solid var(--sabeco-gold)',
                                                            borderRadius: 'var(--radius-sm)',
                                                            textAlign: 'center',
                                                            fontSize: 'var(--font-size-sm)',
                                                        }}
                                                    />
                                                </td>
                                                <td style={{ fontWeight: 600, color: bt.plato === lagerPlato ? 'var(--sabeco-green)' : 'var(--sabeco-red)' }}>
                                                    {(bt.plato / lagerPlato).toFixed(4)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div style={{ marginTop: 'var(--spacing-md)', padding: 'var(--spacing-sm)', background: 'var(--sabeco-cream)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--font-size-sm)' }}>
                                    <strong>📌 Lager tham chiếu:</strong> Plato = {lagerPlato} → Hệ số = 1.0000
                                    <br />
                                    <strong>📌 Công thức:</strong> Hệ số QĐ = Plato<sub>bia</sub> / {lagerPlato}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
