'use client';

interface MetricData {
    label: string;
    value: string | number;
    change?: string;
    changeType?: 'positive' | 'negative';
}

interface HeaderProps {
    metrics: MetricData[];
}

export default function Header({ metrics }: HeaderProps) {
    return (
        <header className="header">
            <div className="header-logo">
                <div className="header-logo-icon">S</div>
                <div>
                    <div className="header-title">MATERIAL USAGE & PRICING</div>
                </div>
            </div>

            <div className="header-metrics">
                {metrics.map((metric, index) => (
                    <div key={index} className="metric-card">
                        <div className="metric-card-label">{metric.label}</div>
                        <div className="metric-card-value">
                            {typeof metric.value === 'number'
                                ? metric.value.toLocaleString('en-US', { maximumFractionDigits: 2 })
                                : metric.value}
                        </div>
                        {metric.change && (
                            <div className={`metric-card-change ${metric.changeType || ''}`}>
                                {metric.change}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </header>
    );
}
