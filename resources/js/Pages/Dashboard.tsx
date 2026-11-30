import React from 'react';
import { Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import ScoreRing, { getScoreSemanticColor } from '@/Components/ScoreRing';
import {
    FileText,
    Briefcase,
    AlertCircle,
    Upload,
    CheckCircle2,
    ExternalLink,
    Download,
    Award,
    Layers,
    BarChart3,
    History,
} from 'lucide-react';

interface DashboardProps {
    stats: {
        total_analyzed: number;
        average_score: number | null;
        highest_score: number | null;
        highest_interpretation: string | null;
        average_interpretation: string | null;
    };
    latestAnalysis: {
        id: number;
        filename: string;
        overall_score: number | null;
        interpretation: string | null;
        summary: string | null;
        completed_at: string | null;
    } | null;
    recentAnalyses: Array<{
        id: number;
        filename: string;
        overall_score: number | null;
        interpretation: string | null;
        analysis_status: string;
        completed_at: string | null;
        created_at: string | null;
    }>;
    dbError: string | null;
}

const rubricOverview = [
    { name: 'Work Experience', weight: 20, desc: 'Dampak, kata kerja aktif & hasil terukur' },
    { name: 'CV Structure', weight: 15, desc: 'Hierarki bagian & keterbacaan visual' },
    { name: 'Skills & Relevance', weight: 15, desc: 'Keahlian teknis, soft skills & pengelompokan' },
    { name: 'Professional Summary', weight: 10, desc: 'Kejelasan profil & nada profesional' },
    { name: 'Education', weight: 10, desc: 'Riwayat akademik & relevansi posisi' },
    { name: 'Achievements', weight: 10, desc: 'Bukti pencapaian & konteks proyek' },
    { name: 'Language & Grammar', weight: 10, desc: 'Konsistensi tata bahasa & kosakata' },
    { name: 'ATS Readability', weight: 10, desc: 'Ekstraksi teks, heading & kontak standar' },
];

export default function Dashboard({
    stats,
    latestAnalysis,
    recentAnalyses,
    dbError,
}: DashboardProps) {
    return (
        <AppLayout
            title="Executive CV Workspace"
            subtitle="Pantau kualitas dokumen CV Anda, tinjau evaluasi rubrik 8 dimensi, dan kelola riwayat analisis lokal."
            primaryAction={{
                label: 'Unggah & Analisis CV Baru',
                href: '/analyzer',
            }}
        >
            {dbError && (
                <div
                    role="alert"
                    className="mb-6 bg-[#FEF2F2] border border-[#F87171] rounded-lg p-4 flex items-start gap-3 text-[#991B1B]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <div className="text-sm">
                        <p className="font-semibold">Peringatan Koneksi Database</p>
                        <p className="mt-1">{dbError}</p>
                    </div>
                </div>
            )}

            <section aria-labelledby="hero-dossier-heading" className="mb-8">
                {latestAnalysis ? (
                    <div className="bg-[#0F172A] text-white rounded-xl border border-[#1E293B] p-6 sm:p-8">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                            <div className="lg:col-span-3 flex flex-col items-center justify-center bg-[#1E293B] border border-[#334155] rounded-xl p-5 text-center">
                                <span className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-3">
                                    Skor Evaluasi Terbaru
                                </span>
                                <ScoreRing
                                    score={latestAnalysis.overall_score}
                                    size={124}
                                    strokeWidth={10}
                                    theme="dark"
                                    label="Skor Evaluasi Terbaru"
                                />
                                {latestAnalysis.interpretation && (
                                    <span className="mt-3 inline-block text-xs font-semibold px-3 py-1 rounded-md bg-[#1D4ED8] text-white border border-[#3B82F6]">
                                        {latestAnalysis.interpretation}
                                    </span>
                                )}
                            </div>

                            <div className="lg:col-span-9 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                                    <div>
                                        <span className="text-xs font-mono text-[#93C5FD] uppercase tracking-wider block">
                                            Laporan Evaluasi CV Terakhir • Sesi #{latestAnalysis.id}
                                        </span>
                                        <h2
                                            id="hero-dossier-heading"
                                            className="text-lg sm:text-xl font-bold text-white mt-0.5"
                                        >
                                            {latestAnalysis.filename}
                                        </h2>
                                    </div>
                                    <span className="text-xs font-mono text-[#94A3B8] bg-[#1E293B] px-3 py-1.5 rounded-md border border-[#334155]">
                                        Selesai: {latestAnalysis.completed_at}
                                    </span>
                                </div>

                                {latestAnalysis.summary && (
                                    <p className="text-sm text-[#E2E8F0] leading-relaxed">
                                        {latestAnalysis.summary}
                                    </p>
                                )}

                                <div className="pt-2 flex flex-wrap items-center gap-3">
                                    <Link
                                        href={`/analyses/${latestAnalysis.id}`}
                                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#2563EB] transition-colors"
                                    >
                                        <ExternalLink className="w-4 h-4" aria-hidden={true} />
                                        <span>Buka Rincian 8 Kategori & Saran Rewrite</span>
                                    </Link>
                                    <a
                                        href={`/analyses/${latestAnalysis.id}/report`}
                                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1E293B] border border-[#334155] text-white text-xs font-semibold hover:bg-[#334155] transition-colors"
                                    >
                                        <Download className="w-4 h-4" aria-hidden={true} />
                                        <span>Unduh Laporan PDF (A4)</span>
                                    </a>
                                    <Link
                                        href="/job-matching"
                                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-transparent border border-[#475569] text-[#E2E8F0] text-xs font-medium hover:bg-[#1E293B] transition-colors"
                                    >
                                        <Briefcase className="w-4 h-4" aria-hidden={true} />
                                        <span>Cocokkan dengan Lowongan Kerja</span>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="bg-[#0F172A] text-white rounded-xl border border-[#1E293B] p-6 sm:p-8">
                        <div className="max-w-2xl space-y-3">
                            <span className="inline-block text-xs font-mono uppercase tracking-wider text-[#93C5FD]">
                                Studio Evaluasi CV Lokal
                            </span>
                            <h2
                                id="hero-dossier-heading"
                                className="text-xl sm:text-2xl font-bold text-white"
                            >
                                Mulai Analisis Dokumen CV Pertama Anda
                            </h2>
                            <p className="text-sm text-[#CBD5E1] leading-relaxed">
                                Unggah file PDF CV Anda untuk mengekstrak teks secara lokal, menghitung skor tertimbang pada 8 kategori standar profesional, memeriksa keterbacaan ATS, dan mendapatkan perbandingan perbaikan kalimat Before & After.
                            </p>
                            <div className="pt-2">
                                <Link
                                    href="/analyzer"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#2563EB]"
                                >
                                    <Upload className="w-4 h-4" aria-hidden={true} />
                                    <span>Unggah Dokumen PDF CV</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </section>

            <section aria-labelledby="stats-heading" className="mb-8">
                <h2 id="stats-heading" className="sr-only">
                    Statistik Analisis CV
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#CBD5E1] rounded-xl p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
                                Total CV Dianalisis
                            </span>
                            <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#1D4ED8]">
                                <Layers className="w-4 h-4" aria-hidden={true} />
                            </span>
                        </div>
                        <div className="my-3 flex items-baseline gap-2">
                            <span className="text-3xl font-bold font-mono text-[#0F172A]">
                                {stats.total_analyzed}
                            </span>
                            <span className="text-xs font-medium text-[#475569]">
                                sesi evaluasi selesai
                            </span>
                        </div>
                        <div className="pt-2.5 border-t border-[#E2E8F0] text-xs text-[#475569] flex items-center justify-between">
                            <span>Penyimpanan database</span>
                            <span className="font-mono text-[#0F172A] font-medium">
                                MySQL Lokal
                            </span>
                        </div>
                    </div>

                    <div className="bg-white border border-[#CBD5E1] rounded-xl p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
                                Rata-rata Skor CV
                            </span>
                            <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#1D4ED8]">
                                <BarChart3 className="w-4 h-4" aria-hidden={true} />
                            </span>
                        </div>
                        <div className="my-3 flex items-baseline justify-between">
                            <span className="text-3xl font-bold font-mono text-[#0F172A]">
                                {stats.average_score !== null
                                    ? `${stats.average_score}/100`
                                    : 'Belum ada'}
                            </span>
                            {stats.average_interpretation && (
                                <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                                    {stats.average_interpretation}
                                </span>
                            )}
                        </div>
                        <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#1D4ED8]"
                                style={{ width: `${stats.average_score ?? 0}%` }}
                            />
                        </div>
                    </div>

                    <div className="bg-white border border-[#CBD5E1] rounded-xl p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
                                Skor CV Tertinggi
                            </span>
                            <span className="w-8 h-8 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D]">
                                <Award className="w-4 h-4" aria-hidden={true} />
                            </span>
                        </div>
                        <div className="my-3 flex items-baseline justify-between">
                            <span className="text-3xl font-bold font-mono text-[#0F172A]">
                                {stats.highest_score !== null
                                    ? `${stats.highest_score}/100`
                                    : 'Belum ada'}
                            </span>
                            {stats.highest_interpretation && (
                                <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#F0FDF4] text-[#166534] border border-[#86EFAC]">
                                    {stats.highest_interpretation}
                                </span>
                            )}
                        </div>
                        <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#15803D]"
                                style={{ width: `${stats.highest_score ?? 0}%` }}
                            />
                        </div>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-6">
                    <section
                        aria-labelledby="recent-history-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                    >
                        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4 mb-4">
                            <div>
                                <h2
                                    id="recent-history-heading"
                                    className="text-base font-bold text-[#0F172A]"
                                >
                                    Riwayat Evaluasi Terbaru
                                </h2>
                                <p className="text-xs text-[#475569] mt-0.5">
                                    Klik nama dokumen untuk membuka rincian skor atau unduh laporan PDF
                                </p>
                            </div>
                            <Link
                                href="/history"
                                className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E3A8A] underline"
                            >
                                Lihat Semua Arsip
                            </Link>
                        </div>

                        {recentAnalyses.length > 0 ? (
                            <div className="space-y-3">
                                {recentAnalyses.map((item) => {
                                    const sem = getScoreSemanticColor(item.overall_score);
                                    return (
                                        <div
                                            key={item.id}
                                            className="p-4 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white hover:border-[#94A3B8] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div className="space-y-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-xs text-[#475569]">
                                                        #{item.id}
                                                    </span>
                                                    <Link
                                                        href={`/analyses/${item.id}`}
                                                        className="text-sm font-bold text-[#0F172A] hover:text-[#1D4ED8] underline truncate"
                                                    >
                                                        {item.filename}
                                                    </Link>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                                                    <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                                                        <CheckCircle2
                                                            className="w-3.5 h-3.5"
                                                            aria-hidden={true}
                                                        />
                                                        {item.analysis_status}
                                                    </span>
                                                    <span>•</span>
                                                    <span>
                                                        {item.completed_at || item.created_at}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 shrink-0">
                                                {item.overall_score !== null ? (
                                                    <div
                                                        className={`px-3 py-1.5 rounded-md border ${sem.bg} ${sem.border} ${sem.text} text-right`}
                                                    >
                                                        <span className="font-mono font-bold text-base block leading-none">
                                                            {item.overall_score}/100
                                                        </span>
                                                        <span className="text-[10px] font-semibold block mt-0.5">
                                                            {item.interpretation}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs font-mono text-[#475569]">
                                                        Menunggu
                                                    </span>
                                                )}

                                                <Link
                                                    href={`/analyses/${item.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF] hover:border-[#1D4ED8]"
                                                >
                                                    <span>Buka</span>
                                                    <ExternalLink
                                                        className="w-3.5 h-3.5"
                                                        aria-hidden={true}
                                                    />
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="py-8 text-center bg-[#F8FAFC] border border-dashed border-[#94A3B8] rounded-lg px-4">
                                <FileText
                                    className="w-8 h-8 text-[#475569] mx-auto mb-2"
                                    aria-hidden={true}
                                />
                                <p className="text-sm font-semibold text-[#0F172A]">
                                    Belum Ada Riwayat Evaluasi
                                </p>
                                <p className="text-xs text-[#475569] mt-1">
                                    Setelah Anda mengunggah dan menganalisis CV, daftar sesi evaluasi akan muncul di sini.
                                </p>
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="quick-actions-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                    >
                        <h2
                            id="quick-actions-heading"
                            className="text-base font-bold text-[#0F172A] border-b border-[#CBD5E1] pb-3 mb-4"
                        >
                            Alur Kerja Cepat
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            <Link
                                href="/analyzer"
                                className="p-4 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#1D4ED8] transition-colors flex flex-col justify-between min-h-[104px]"
                            >
                                <Upload className="w-5 h-5 text-[#1D4ED8]" aria-hidden={true} />
                                <div className="mt-3">
                                    <span className="text-xs font-bold text-[#0F172A] block">
                                        Evaluasi PDF Baru
                                    </span>
                                    <span className="text-[11px] text-[#475569] block mt-0.5">
                                        Ekstrak & nilai 8 rubrik
                                    </span>
                                </div>
                            </Link>
                            <Link
                                href="/job-matching"
                                className="p-4 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#1D4ED8] transition-colors flex flex-col justify-between min-h-[104px]"
                            >
                                <Briefcase className="w-5 h-5 text-[#1D4ED8]" aria-hidden={true} />
                                <div className="mt-3">
                                    <span className="text-xs font-bold text-[#0F172A] block">
                                        Job Matching
                                    </span>
                                    <span className="text-[11px] text-[#475569] block mt-0.5">
                                        Uji kecocokan lowongan
                                    </span>
                                </div>
                            </Link>
                            <Link
                                href="/history"
                                className="p-4 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#1D4ED8] transition-colors flex flex-col justify-between min-h-[104px]"
                            >
                                <History className="w-5 h-5 text-[#1D4ED8]" aria-hidden={true} />
                                <div className="mt-3">
                                    <span className="text-xs font-bold text-[#0F172A] block">
                                        Komparasi Skor
                                    </span>
                                    <span className="text-[11px] text-[#475569] block mt-0.5">
                                        Bandingkan 2 versi CV
                                    </span>
                                </div>
                            </Link>
                        </div>
                    </section>
                </div>

                <div className="lg:col-span-5">
                    <section
                        aria-labelledby="rubric-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                    >
                        <div className="border-b border-[#CBD5E1] pb-4 mb-4 flex items-center justify-between">
                            <div>
                                <h2
                                    id="rubric-heading"
                                    className="text-base font-bold text-[#0F172A]"
                                >
                                    Matriks Bobot Rubrik CV
                                </h2>
                                <p className="text-xs text-[#475569] mt-0.5">
                                    Standar kalkulasi skor tertimbang (Total 100%)
                                </p>
                            </div>
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#0F172A] text-white">
                                8 Dimensi
                            </span>
                        </div>
                        <div className="space-y-3.5">
                            {rubricOverview.map((cat) => (
                                <div
                                    key={cat.name}
                                    className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5"
                                >
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-[#0F172A]">
                                            {cat.name}
                                        </span>
                                        <span className="font-mono font-bold text-[#1E3A8A] bg-[#EFF6FF] px-2 py-0.5 rounded border border-[#BFDBFE]">
                                            {cat.weight}%
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-[#475569]">{cat.desc}</p>
                                    <div className="w-full h-1.5 bg-[#CBD5E1] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#0F172A]"
                                            style={{ width: `${cat.weight * 5}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
