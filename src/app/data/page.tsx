'use client';

import { useState, useEffect, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

interface Upload {
    id: string;
    filename: string;
    file_type: string;
    month: number;
    year: number;
    row_count: number;
    uploaded_at: string;
}

export default function DataPage() {
    const [uploads, setUploads] = useState<Upload[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [message, setMessage] = useState('');

    const [filters, setFilters] = useState({
        year: '2026', month: 'all', brewery: 'all', materialType: 'all', material: 'all',
    });

    const handleFilterChange = (key: string, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const fetchUploads = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/api/upload');
        const data = await res.json();
        setUploads(data.uploads || []);
        setLoading(false);
    }, []);

    useEffect(() => { fetchUploads(); }, [fetchUploads]);

    const handleDelete = async (uploadId: string, filename: string) => {
        if (!confirm(`Xác nhận xóa "${filename}" và toàn bộ dữ liệu liên quan?`)) return;
        setDeleting(uploadId);
        setMessage('');

        const res = await fetch('/api/upload', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uploadId }),
        });
        const data = await res.json();
        setDeleting(null);

        if (data.success) {
            setMessage(`✅ ${data.message}`);
            fetchUploads();
        } else {
            setMessage(`❌ ${data.error}`);
        }
    };

    const handleDeleteAll = async () => {
        if (!confirm('⚠️ XÓA TOÀN BỘ dữ liệu? Hành động này không thể hoàn tác!')) return;
        if (!confirm('Xác nhận lần 2: Bạn chắc chắn muốn xóa HẾT?')) return;
        setDeleting('all');
        setMessage('');

        const res = await fetch('/api/upload', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deleteAll: true }),
        });
        const data = await res.json();
        setDeleting(null);

        if (data.success) {
            setMessage(`✅ ${data.message}`);
            fetchUploads();
        } else {
            setMessage(`❌ ${data.error}`);
        }
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString('vi-VN', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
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
                        🗂️ Quản Lý Dữ Liệu
                    </h2>
                    <p style={{ color: 'var(--sabeco-text-light)', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-sm)' }}>
                        Xem và xóa các file đã upload. Xóa sẽ cascade xóa toàn bộ dữ liệu liên quan (usage, scores, ranking).
                    </p>

                    <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-lg)' }}>
                        <button
                            className="toggle-btn"
                            onClick={handleDeleteAll}
                            disabled={deleting !== null || uploads.length === 0}
                            style={{ background: 'var(--sabeco-red)', color: '#fff', border: 'none' }}
                        >
                            {deleting === 'all' ? '⏳ Đang xóa...' : '🗑️ Xóa Toàn Bộ'}
                        </button>
                        <button className="toggle-btn active" onClick={fetchUploads}>
                            🔄 Refresh
                        </button>
                    </div>

                    {message && (
                        <p style={{ marginBottom: 'var(--spacing-md)', fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                            {message}
                        </p>
                    )}

                    {loading ? (
                        <p>⏳ Đang load...</p>
                    ) : uploads.length === 0 ? (
                        <div className="chart-card" style={{ textAlign: 'center', padding: 'var(--spacing-2xl)' }}>
                            <p style={{ fontSize: '32px', marginBottom: 'var(--spacing-sm)' }}>📭</p>
                            <p>Chưa có dữ liệu nào. Vào <strong>Upload Data</strong> để tải file.</p>
                        </div>
                    ) : (
                        <div className="chart-card">
                            <div className="chart-card-title">
                                📋 Danh Sách Upload ({uploads.length} files)
                            </div>
                            <div style={{ padding: 'var(--spacing-md)', overflowX: 'auto' }}>
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '50px' }}>#</th>
                                            <th>File</th>
                                            <th style={{ width: '90px' }}>Loại</th>
                                            <th style={{ width: '80px' }}>Tháng</th>
                                            <th style={{ width: '60px' }}>Năm</th>
                                            <th style={{ width: '80px' }}>Số dòng</th>
                                            <th style={{ width: '150px' }}>Ngày upload</th>
                                            <th style={{ width: '80px' }}>Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {uploads.map((u, idx) => (
                                            <tr key={u.id} style={{ opacity: deleting === u.id ? 0.5 : 1 }}>
                                                <td style={{ color: 'var(--sabeco-text-light)' }}>{idx + 1}</td>
                                                <td style={{ fontWeight: 600, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {u.filename}
                                                </td>
                                                <td>
                                                    {u.file_type === 'nvl' ? (
                                                        <span className="badge badge-success">📦 NVL</span>
                                                    ) : (
                                                        <span className="badge badge-warning">⚡ Energy</span>
                                                    )}
                                                </td>
                                                <td style={{ textAlign: 'center' }}>T{u.month}</td>
                                                <td style={{ textAlign: 'center' }}>{u.year}</td>
                                                <td style={{ textAlign: 'center', fontWeight: 600 }}>{u.row_count.toLocaleString()}</td>
                                                <td style={{ fontSize: 'var(--font-size-xs)' }}>{formatDate(u.uploaded_at)}</td>
                                                <td>
                                                    <button
                                                        onClick={() => handleDelete(u.id, u.filename)}
                                                        disabled={deleting !== null}
                                                        style={{
                                                            background: 'none',
                                                            border: '1px solid var(--sabeco-red)',
                                                            color: 'var(--sabeco-red)',
                                                            padding: '4px 8px',
                                                            borderRadius: 'var(--radius-sm)',
                                                            cursor: 'pointer',
                                                            fontSize: 'var(--font-size-xs)',
                                                        }}
                                                    >
                                                        {deleting === u.id ? '⏳' : '🗑️ Xóa'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
