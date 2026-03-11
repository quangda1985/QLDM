'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarProps {
    filters: {
        year: string;
        month: string;
        brewery: string;
        materialType: string;
        material: string;
    };
    onFilterChange: (key: string, value: string) => void;
    breweries: string[];
    materials: string[];
}

export default function Sidebar({ filters, onFilterChange, breweries, materials }: SidebarProps) {
    const pathname = usePathname();

    return (
        <aside className="sidebar">
            {/* Navigation */}
            <nav>
                <ul className="nav-links" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
                    <li>
                        <Link href="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
                            📊 Dashboard
                        </Link>
                    </li>
                    <li>
                        <Link href="/upload" className={`nav-link ${pathname === '/upload' ? 'active' : ''}`}>
                            📤 Upload Data
                        </Link>
                    </li>
                    <li>
                        <Link href="/ranking" className={`nav-link ${pathname === '/ranking' ? 'active' : ''}`}>
                            🏆 Ranking Config
                        </Link>
                    </li>
                    <li>
                        <Link href="/settings" className={`nav-link ${pathname === '/settings' ? 'active' : ''}`}>
                            ⚙️ Hệ số Plato
                        </Link>
                    </li>
                    <li>
                        <Link href="/data" className={`nav-link ${pathname === '/data' ? 'active' : ''}`}>
                            🗂️ Quản Lý Data
                        </Link>
                    </li>
                </ul>
            </nav>

            {/* Filters */}
            <div style={{ marginTop: 'var(--spacing-md)', paddingTop: 'var(--spacing-md)', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
                <div className="sidebar-section">
                    <div className="sidebar-section-label">Year</div>
                    <select
                        className="sidebar-select"
                        value={filters.year}
                        onChange={(e) => onFilterChange('year', e.target.value)}
                    >
                        <option value="2026">2026</option>
                        <option value="2025">2025</option>
                    </select>
                </div>

                <div className="sidebar-section">
                    <div className="sidebar-section-label">Month</div>
                    <select
                        className="sidebar-select"
                        value={filters.month}
                        onChange={(e) => onFilterChange('month', e.target.value)}
                    >
                        <option value="all">All</option>
                        {Array.from({ length: 12 }, (_, i) => (
                            <option key={i + 1} value={String(i + 1)}>
                                {new Date(2026, i).toLocaleString('en', { month: 'short' })}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="sidebar-section">
                    <div className="sidebar-section-label">Brewery</div>
                    <select
                        className="sidebar-select"
                        value={filters.brewery}
                        onChange={(e) => onFilterChange('brewery', e.target.value)}
                    >
                        <option value="all">All</option>
                        {breweries.map((b) => (
                            <option key={b} value={b}>{b}</option>
                        ))}
                    </select>
                </div>

                <div className="sidebar-section">
                    <div className="sidebar-section-label">Material Type</div>
                    <select
                        className="sidebar-select"
                        value={filters.materialType}
                        onChange={(e) => onFilterChange('materialType', e.target.value)}
                    >
                        <option value="all">All</option>
                    </select>
                </div>

                <div className="sidebar-section">
                    <div className="sidebar-section-label">Material</div>
                    <select
                        className="sidebar-select"
                        value={filters.material}
                        onChange={(e) => onFilterChange('material', e.target.value)}
                    >
                        <option value="all">All</option>
                        {materials.map((m) => (
                            <option key={m} value={m}>{m}</option>
                        ))}
                    </select>
                </div>
            </div>
        </aside>
    );
}
