import React from 'react';

interface ScoreRingProps {
    score: number | null;
    size?: number;
    strokeWidth?: number;
    theme?: 'light' | 'dark';
    label?: string;
}

export function getScoreSemanticColor(score: number | null): {
    stroke: string;
    bg: string;
    border: string;
    text: string;
    bar: string;
} {
    if (score === null) {
        return {
            stroke: '#64748B',
            bg: 'bg-[#F1F5F9]',
            border: 'border-[#CBD5E1]',
            text: 'text-[#334155]',
            bar: 'bg-[#64748B]',
        };
    }

    if (score >= 80) {
        return {
            stroke: '#16A34A',
            bg: 'bg-[#F0FDF4]',
            border: 'border-[#86EFAC]',
            text: 'text-[#166534]',
            bar: 'bg-[#15803D]',
        };
    }

    if (score >= 70) {
        return {
            stroke: '#2563EB',
            bg: 'bg-[#EFF6FF]',
            border: 'border-[#93C5FD]',
            text: 'text-[#1E3A8A]',
            bar: 'bg-[#1D4ED8]',
        };
    }

    if (score >= 60) {
        return {
            stroke: '#D97706',
            bg: 'bg-[#FFFBEB]',
            border: 'border-[#FCD34D]',
            text: 'text-[#92400E]',
            bar: 'bg-[#B45309]',
        };
    }

    return {
        stroke: '#DC2626',
        bg: 'bg-[#FEF2F2]',
        border: 'border-[#FCA5A5]',
        text: 'text-[#991B1B]',
        bar: 'bg-[#B91C1C]',
    };
}

export default function ScoreRing({
    score,
    size = 128,
    strokeWidth = 10,
    theme = 'light',
    label = 'SKOR',
}: ScoreRingProps) {
    const normalizedScore = score !== null ? Math.max(0, Math.min(100, score)) : 0;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset =
        circumference - (normalizedScore / 100) * circumference;

    const colors = getScoreSemanticColor(score);
    const trackColor = theme === 'dark' ? '#1E293B' : '#E2E8F0';
    const mainTextColor = theme === 'dark' ? 'text-white' : 'text-[#0F172A]';
    const subTextColor = theme === 'dark' ? 'text-[#94A3B8]' : 'text-[#475569]';

    return (
        <div
            className="relative inline-flex items-center justify-center shrink-0"
            style={{ width: size, height: size }}
            role="img"
            aria-label={`${label}: ${score !== null ? `${score} dari 100` : 'Belum tersedia'}`}
        >
            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90 transform"
                aria-hidden="true"
            >
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke={trackColor}
                    strokeWidth={strokeWidth}
                />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke={theme === 'dark' && score !== null && score >= 80 ? '#4ADE80' : theme === 'dark' && score !== null && score >= 70 ? '#60A5FA' : colors.stroke}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                    className={`font-mono font-bold tracking-tight leading-none ${mainTextColor}`}
                    style={{ fontSize: size >= 120 ? '1.875rem' : '1.35rem' }}
                >
                    {score !== null ? score : '-'}
                </span>
                <span className={`font-mono text-[11px] mt-1 ${subTextColor}`}>
                    / 100
                </span>
            </div>
        </div>
    );
}
