'use client';

import { useState, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

interface UploadResult {
    success: boolean;
    fileType: 'nvl' | 'energy';
    uploadId: string;
    filename: string;
    month: number;
    year: number;
    rowCount: number;
    preview: Record<string, unknown>[];
    error?: string;
}

export default function UploadPage() {
    const [dragOver, setDragOver] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [status, setStatus] = useState<'idle' | 'preview' | 'uploading' | 'success' | 'error'>('idle');
    const [result, setResult] = useState<UploadResult | null>(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [progress, setProgress] = useState('');

    const [filters, setFilters] = useState({
        year: '2026', month: 'all', brewery: 'all', materialType: 'all', material: 'all',
    });

    const handleFilterChange = (key: string, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile && (droppedFile.name.endsWith('.xlsx') || droppedFile.name.endsWith('.xls'))) {
            setFile(droppedFile);
            setStatus('preview');
            setErrorMsg('');
        } else {
            setErrorMsg('Chỉ hỗ trợ file .xlsx hoặc .xls');
        }
    }, []);

    const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            setStatus('preview');
            setErrorMsg('');
        }
    }, []);

    const handleUpload = async () => {
        if (!file) return;
        setStatus('uploading');
        setProgress('Đang upload file...');

        try {
            const formData = new FormData();
            formData.append('file', file);

            setProgress('Đang parse và lưu dữ liệu...');
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                setStatus('error');
                setErrorMsg(data.error || 'Upload thất bại');
                return;
            }

            setResult(data);
            setStatus('success');
        } catch (err) {
            setStatus('error');
            setErrorMsg(err instanceof Error ? err.message : 'Lỗi không xác định');
        }
    };

    const resetUpload = () => {
        setFile(null);
        setResult(null);
        setStatus('idle');
        setErrorMsg('');
        setProgress('');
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
                    <h2 style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--sabeco-red)' }}>
                        📤 Upload Dữ Liệu
                    </h2>
                    <p style={{ color: 'var(--sabeco-text-light)', marginBottom: 'var(--spacing-lg)', fontSize: 'var(--font-size-sm)' }}>
                        Hỗ trợ: <strong>DM_nguyenvatlieu</strong> (NVL - 11 cột) và <strong>DM_nangluong_quydoi_lager</strong> (Năng lượng - 5 cột). Tự động nhận dạng loại file.
                    </p>

                    {/* Idle — Dropzone */}
                    {status === 'idle' && (
                        <div
                            className={`dropzone ${dragOver ? 'drag-over' : ''}`}
                            onDrop={handleDrop}
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onClick={() => document.getElementById('file-input')?.click()}
                        >
                            <div className="dropzone-icon">📁</div>
                            <div className="dropzone-text">Kéo thả file Excel vào đây</div>
                            <div className="dropzone-subtext">hoặc click để chọn file (.xlsx, .xls)</div>
                            <input
                                id="file-input"
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={handleFileSelect}
                                style={{ display: 'none' }}
                            />
                        </div>
                    )}

                    {/* Preview */}
                    {status === 'preview' && file && (
                        <div className="chart-card">
                            <div className="chart-card-title">📄 Preview File</div>
                            <div style={{ padding: 'var(--spacing-md)' }}>
                                <table className="data-table" style={{ marginBottom: 'var(--spacing-md)' }}>
                                    <tbody>
                                        <tr><td style={{ fontWeight: 600, width: '120px' }}>File</td><td>{file.name}</td></tr>
                                        <tr><td style={{ fontWeight: 600 }}>Size</td><td>{(file.size / 1024).toFixed(1)} KB</td></tr>
                                        <tr>
                                            <td style={{ fontWeight: 600 }}>Loại file</td>
                                            <td>
                                                {file.name.toLowerCase().includes('nangluong') ? (
                                                    <span className="badge badge-warning">⚡ Năng lượng quy đổi</span>
                                                ) : file.name.toLowerCase().includes('nguyenvatlieu') ? (
                                                    <span className="badge badge-success">📦 Nguyên vật liệu</span>
                                                ) : (
                                                    <span className="badge">🔍 Auto-detect khi upload</span>
                                                )}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                                    <button className="toggle-btn active" onClick={handleUpload}>
                                        ✅ Upload & Process
                                    </button>
                                    <button className="toggle-btn" onClick={resetUpload}>
                                        ❌ Hủy
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Uploading */}
                    {status === 'uploading' && (
                        <div className="chart-card" style={{ textAlign: 'center', padding: 'var(--spacing-2xl)' }}>
                            <div style={{ fontSize: '32px', marginBottom: 'var(--spacing-md)' }}>⏳</div>
                            <p style={{ fontWeight: 600 }}>{progress}</p>
                            <p style={{ color: 'var(--sabeco-text-light)', marginTop: 'var(--spacing-sm)', fontSize: 'var(--font-size-sm)' }}>
                                File: {file?.name}
                            </p>
                        </div>
                    )}

                    {/* Error */}
                    {status === 'error' && (
                        <div className="chart-card" style={{ textAlign: 'center', padding: 'var(--spacing-2xl)' }}>
                            <div style={{ fontSize: '32px', marginBottom: 'var(--spacing-md)' }}>❌</div>
                            <p style={{ color: 'var(--sabeco-red-alert)', fontWeight: 700, fontSize: '18px' }}>
                                Upload thất bại
                            </p>
                            <p style={{ color: 'var(--sabeco-text-light)', marginTop: 'var(--spacing-sm)' }}>
                                {errorMsg}
                            </p>
                            <button className="toggle-btn" onClick={resetUpload} style={{ marginTop: 'var(--spacing-lg)' }}>
                                🔄 Thử lại
                            </button>
                        </div>
                    )}

                    {/* Success */}
                    {status === 'success' && result && (
                        <div className="chart-card">
                            <div className="chart-card-title" style={{ color: 'var(--sabeco-green)' }}>
                                ✅ Upload Thành Công!
                            </div>
                            <div style={{ padding: 'var(--spacing-md)' }}>
                                <table className="data-table" style={{ marginBottom: 'var(--spacing-md)' }}>
                                    <tbody>
                                        <tr>
                                            <td style={{ fontWeight: 600, width: '120px' }}>Loại file</td>
                                            <td>
                                                {result.fileType === 'nvl' ? (
                                                    <span className="badge badge-success">📦 Nguyên vật liệu</span>
                                                ) : (
                                                    <span className="badge badge-warning">⚡ Năng lượng quy đổi</span>
                                                )}
                                            </td>
                                        </tr>
                                        <tr><td style={{ fontWeight: 600 }}>File</td><td>{result.filename}</td></tr>
                                        <tr><td style={{ fontWeight: 600 }}>Tháng/Năm</td><td>{result.month}/{result.year}</td></tr>
                                        <tr><td style={{ fontWeight: 600 }}>Số dòng</td><td>{result.rowCount.toLocaleString()}</td></tr>
                                    </tbody>
                                </table>

                                {/* Data Preview */}
                                <div style={{ marginBottom: 'var(--spacing-md)' }}>
                                    <div style={{ fontWeight: 600, marginBottom: 'var(--spacing-sm)', color: 'var(--sabeco-red)' }}>
                                        Preview (10 dòng đầu):
                                    </div>
                                    <div style={{ overflowX: 'auto' }}>
                                        <table className="data-table">
                                            <thead>
                                                <tr>
                                                    {result.preview.length > 0 &&
                                                        Object.keys(result.preview[0]).map((key) => (
                                                            <th key={key}>{key}</th>
                                                        ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {result.preview.map((row, idx) => (
                                                    <tr key={idx}>
                                                        {Object.values(row).map((val, i) => (
                                                            <td key={i}>
                                                                {typeof val === 'number' ? val.toLocaleString('en-US', { maximumFractionDigits: 4 }) : String(val)}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                                    <button className="toggle-btn active" onClick={() => window.location.href = '/'}>
                                        📊 Xem Dashboard
                                    </button>
                                    <button className="toggle-btn" onClick={resetUpload}>
                                        📤 Upload tiếp
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {errorMsg && status === 'idle' && (
                        <p style={{ color: 'var(--sabeco-red-alert)', marginTop: 'var(--spacing-sm)', fontSize: 'var(--font-size-sm)' }}>
                            {errorMsg}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
