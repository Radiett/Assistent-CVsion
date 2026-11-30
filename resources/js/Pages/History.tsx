import React, { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { getScoreSemanticColor } from '@/Components/ScoreRing';
import {
    Search,
    AlertCircle,
    Upload,
    Trash2,
    ExternalLink,
    CheckCircle2,
    Download,
    GitCompare,
} from 'lucide-react';

interface ComparisonItem {
    id: number;
    filename: string;
    analysis_date: string | null;
    overall_score: number | null;
    interpretation: string | null;
    category_scores: Record<string, number>;
}

interface HistoryProps {
    analyses: Array<{
        id: number;
        filename: string;
        upload_date: string | null;
        analysis_date: string | null;
        overall_score: number | null;
        interpretation: string | null;
        analysis_status: string;
        has_report: boolean;
    }>;
    filters: {
        search: string;
        sort: string;
        date_from?: string;
        date_to?: string;
        compare_left?: number | null;
        compare_right?: number | null;
    };
    comparison: {
        left: ComparisonItem;
        right: ComparisonItem;
    } | null;
    rubricWeights: Array<{
        key: string;
        name: string;
        weight: number;
    }>;
    dbError: string | null;
}

export default function History({
    analyses,
    filters,
    comparison,
    rubricWeights,
    dbError,
}: HistoryProps) {
    const { props } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>();
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [sortBy, setSortBy] = useState(filters.sort || 'latest');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [compareLeft, setCompareLeft] = useState<string>(
        filters.compare_left ? String(filters.compare_left) : ''
    );
    const [compareRight, setCompareRight] = useState<string>(
        filters.compare_right ? String(filters.compare_right) : ''
    );

    const handleFilterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/history',
            {
                search: searchQuery,
                sort: sortBy,
                date_from: dateFrom,
                date_to: dateTo,
                compare_left: compareLeft || undefined,
                compare_right: compareRight || undefined,
            },
            { preserveState: true }
        );
    };

    const handleCompareSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/history',
            {
                search: searchQuery || undefined,
                sort: sortBy,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
                compare_left: compareLeft,
                compare_right: compareRight,
            },
            { preserveState: true }
        );
    };

    const handleDeleteAnalysis = (id: number, filename: string) => {
        if (
            !window.confirm(
                `Hapus sesi analisis #${id} untuk dokumen "${filename}"?`
            )
        ) {
            return;
        }
        router.delete(`/analyses/${id}`);
    };

    const completedAnalyses = analyses.filter(
        (a) => a.analysis_status === 'completed'
    );

    return (
        <AppLayout
            badge="Arsip & Komparasi Lokal"
            title="Analysis History & Version Comparison"
            subtitle="Telusuri arsip seluruh sesi evaluasi CV, filter rentang tanggal, bandingkan perkembangan skor antar-versi CV, dan ekspor laporan PDF A4."
            primaryAction={{
                label: 'Analisis CV Baru',
                href: '/analyzer',
            }}
        >
            {dbError && (
                <div
                    role="alert"
                    className="mb-6 bg-[#FEF2F2] border border-[#F87171] rounded-xl p-4 flex items-start gap-3 text-[#991B1B]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm">{dbError}</p>
                </div>
            )}

            {props.flash?.success && (
                <div
                    role="status"
                    className="mb-6 bg-[#F0FDF4] border border-[#86EFAC] rounded-xl p-4 flex items-start gap-3 text-[#166534]"
                >
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm font-medium">{props.flash.success}</p>
                </div>
            )}

            {/* Search, Date Filter & Sort Controls (PRD Section 9) */}
            <section
                aria-labelledby="filter-heading"
                className="bg-white border border-[#CBD5E1] rounded-xl p-6 mb-6"
            >
                <h2
                    id="filter-heading"
                    className="text-sm font-bold text-[#0F172A] border-b border-[#CBD5E1] pb-3 mb-4"
                >
                    Pencarian & Filter Riwayat Analisis
                </h2>
                <form
                    onSubmit={handleFilterSubmit}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
                >
                    <div className="sm:col-span-4">
                        <label
                            htmlFor="history-search-input"
                            className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                        >
                            Cari Nama File CV
                        </label>
                        <input
                            id="history-search-input"
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Ketik nama file PDF..."
                            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 min-h-[44px] text-sm text-[#0F172A]"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <label
                            htmlFor="history-date-from"
                            className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                        >
                            Dari Tanggal
                        </label>
                        <input
                            id="history-date-from"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2.5 min-h-[44px] text-xs text-[#0F172A]"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <label
                            htmlFor="history-date-to"
                            className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                        >
                            Sampai Tanggal
                        </label>
                        <input
                            id="history-date-to"
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2.5 min-h-[44px] text-xs text-[#0F172A]"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <label
                            htmlFor="history-sort-select"
                            className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                        >
                            Urutkan
                        </label>
                        <select
                            id="history-sort-select"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#0F172A]"
                        >
                            <option value="latest">Terbaru</option>
                            <option value="score_desc">Skor Tertinggi</option>
                            <option value="score_asc">Skor Terendah</option>
                        </select>
                    </div>

                    <div className="sm:col-span-2">
                        <button
                            type="submit"
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                        >
                            <Search className="w-4 h-4" aria-hidden={true} />
                            <span>Terapkan</span>
                        </button>
                    </div>
                </form>
            </section>

            {/* Compare Analysis Results Studio (PRD Section 9) */}
            {completedAnalyses.length >= 2 && (
                <section
                    aria-labelledby="compare-heading"
                    className="bg-white border border-[#CBD5E1] rounded-xl p-6 mb-6"
                >
                    <div className="flex items-center gap-2 border-b border-[#CBD5E1] pb-3 mb-4">
                        <GitCompare className="w-4 h-4 text-[#1D4ED8]" aria-hidden={true} />
                        <h2
                            id="compare-heading"
                            className="text-base font-bold text-[#0F172A]"
                        >
                            Matriks Perbandingan Dua Hasil Analisis CV
                        </h2>
                    </div>

                    <form
                        onSubmit={handleCompareSubmit}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
                    >
                        <div className="sm:col-span-5">
                            <label
                                htmlFor="compare-left-select"
                                className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                            >
                                Analisis Pertama (Versi A)
                            </label>
                            <select
                                id="compare-left-select"
                                value={compareLeft}
                                onChange={(e) => setCompareLeft(e.target.value)}
                                className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 min-h-[44px] text-xs font-medium text-[#0F172A]"
                            >
                                <option value="">-- Pilih Analisis A --</option>
                                {completedAnalyses.map((a) => (
                                    <option key={a.id} value={String(a.id)}>
                                        #{a.id} {a.filename} ({a.overall_score}/100)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="sm:col-span-5">
                            <label
                                htmlFor="compare-right-select"
                                className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                            >
                                Analisis Kedua (Versi B)
                            </label>
                            <select
                                id="compare-right-select"
                                value={compareRight}
                                onChange={(e) => setCompareRight(e.target.value)}
                                className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 min-h-[44px] text-xs font-medium text-[#0F172A]"
                            >
                                <option value="">-- Pilih Analisis B --</option>
                                {completedAnalyses.map((a) => (
                                    <option key={a.id} value={String(a.id)}>
                                        #{a.id} {a.filename} ({a.overall_score}/100)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="sm:col-span-2">
                            <button
                                type="submit"
                                disabled={!compareLeft || !compareRight || compareLeft === compareRight}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] disabled:opacity-50"
                            >
                                <GitCompare className="w-4 h-4" aria-hidden={true} />
                                <span>Bandingkan</span>
                            </button>
                        </div>
                    </form>

                    {comparison && (
                        <div className="mt-6 pt-5 border-t border-[#CBD5E1] overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="border-b border-[#CBD5E1] bg-[#0F172A] text-white">
                                        <th className="py-3 px-4 rounded-tl-lg">Kategori Rubrik</th>
                                        <th className="py-3 px-4">
                                            Versi A: #{comparison.left.id} {comparison.left.filename}
                                        </th>
                                        <th className="py-3 px-4">
                                            Versi B: #{comparison.right.id} {comparison.right.filename}
                                        </th>
                                        <th className="py-3 px-4 text-right rounded-tr-lg">
                                            Selisih (B - A)
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#CBD5E1]">
                                    <tr className="font-bold bg-[#EFF6FF]">
                                        <td className="py-3 px-4 text-[#0F172A]">
                                            Skor Akhir (Overall Score)
                                        </td>
                                        <td className="py-3 px-4 font-mono text-sm">
                                            {comparison.left.overall_score ?? 0}/100
                                        </td>
                                        <td className="py-3 px-4 font-mono text-sm">
                                            {comparison.right.overall_score ?? 0}/100
                                        </td>
                                        <td className="py-3 px-4 font-mono text-sm text-right">
                                            {((comparison.right.overall_score ?? 0) -
                                                (comparison.left.overall_score ?? 0)) >
                                            0
                                                ? `+${
                                                      (comparison.right.overall_score ?? 0) -
                                                      (comparison.left.overall_score ?? 0)
                                                  }`
                                                : (comparison.right.overall_score ?? 0) -
                                                  (comparison.left.overall_score ?? 0)}
                                        </td>
                                    </tr>
                                    {rubricWeights.map((rubric) => {
                                        const scoreA =
                                            comparison.left.category_scores[rubric.key] ?? 0;
                                        const scoreB =
                                            comparison.right.category_scores[rubric.key] ?? 0;
                                        const diff = scoreB - scoreA;

                                        return (
                                            <tr key={rubric.key} className="hover:bg-[#F8FAFC]">
                                                <td className="py-2.5 px-4 font-semibold text-[#0F172A]">
                                                    {rubric.name} ({rubric.weight}%)
                                                </td>
                                                <td className="py-2.5 px-4 font-mono">
                                                    {scoreA}/100
                                                </td>
                                                <td className="py-2.5 px-4 font-mono">
                                                    {scoreB}/100
                                                </td>
                                                <td
                                                    className={`py-2.5 px-4 font-mono text-right font-bold ${
                                                        diff > 0
                                                            ? 'text-[#15803D]'
                                                            : diff < 0
                                                            ? 'text-[#B91C1C]'
                                                            : 'text-[#475569]'
                                                    }`}
                                                >
                                                    {diff > 0 ? `+${diff}` : diff}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            <section
                aria-labelledby="history-table-heading"
                className="bg-white border border-[#CBD5E1] rounded-xl p-6"
            >
                <h2
                    id="history-table-heading"
                    className="text-base font-bold text-[#0F172A] border-b border-[#CBD5E1] pb-4 mb-4"
                >
                    Daftar Riwayat Evaluasi ({analyses.length})
                </h2>

                {analyses.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-[#CBD5E1] text-xs font-bold text-[#475569] uppercase bg-[#F8FAFC]">
                                    <th className="py-3 px-4">Dokumen CV</th>
                                    <th className="py-3 px-3">Tanggal Unggah</th>
                                    <th className="py-3 px-3">Tanggal Analisis</th>
                                    <th className="py-3 px-3">Status</th>
                                    <th className="py-3 px-3">Skor & Rubrik</th>
                                    <th className="py-3 px-4 text-right">Aksi & Laporan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#CBD5E1]">
                                {analyses.map((row) => {
                                    const sem = getScoreSemanticColor(row.overall_score);
                                    return (
                                        <tr key={row.id} className="hover:bg-[#F8FAFC]">
                                            <td className="py-3.5 px-4 font-bold text-[#0F172A]">
                                                <span className="font-mono text-xs text-[#475569] mr-2">
                                                    #{row.id}
                                                </span>
                                                <Link
                                                    href={`/analyses/${row.id}`}
                                                    className="text-[#1D4ED8] hover:text-[#1E3A8A] underline"
                                                >
                                                    {row.filename}
                                                </Link>
                                            </td>
                                            <td className="py-3.5 px-3 text-xs text-[#475569]">
                                                {row.upload_date}
                                            </td>
                                            <td className="py-3.5 px-3 text-xs text-[#475569]">
                                                {row.analysis_date}
                                            </td>
                                            <td className="py-3.5 px-3 text-xs font-mono">
                                                <span
                                                    className={`px-2 py-0.5 rounded border ${
                                                        row.analysis_status === 'completed'
                                                            ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                                                            : row.analysis_status === 'failed'
                                                            ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                                                            : 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                                                    }`}
                                                >
                                                    {row.analysis_status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3">
                                                {row.overall_score !== null ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold text-[#0F172A]">
                                                            {row.overall_score}/100
                                                        </span>
                                                        <span
                                                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${sem.bg} ${sem.border} ${sem.text}`}
                                                        >
                                                            {row.interpretation}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-[#475569]">-</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <Link
                                                        href={`/analyses/${row.id}`}
                                                        className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF]"
                                                    >
                                                        <ExternalLink
                                                            className="w-3.5 h-3.5"
                                                            aria-hidden={true}
                                                        />
                                                        <span>Detail</span>
                                                    </Link>

                                                    {row.analysis_status === 'completed' && (
                                                        <a
                                                            href={`/analyses/${row.id}/report`}
                                                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                                                        >
                                                            <Download
                                                                className="w-3.5 h-3.5"
                                                                aria-hidden={true}
                                                            />
                                                            <span>PDF</span>
                                                        </a>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDeleteAnalysis(
                                                                row.id,
                                                                row.filename
                                                            )
                                                        }
                                                        aria-label={`Hapus analisis ${row.filename}`}
                                                        className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                                                    >
                                                        <Trash2
                                                            className="w-3.5 h-3.5"
                                                            aria-hidden={true}
                                                        />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="py-8 text-center bg-[#F8FAFC] border border-dashed border-[#94A3B8] rounded-xl px-4">
                        <p className="text-sm font-bold text-[#0F172A]">
                            Tidak Ada Data Riwayat Analisis
                        </p>
                        <p className="text-xs text-[#475569] mt-1 max-w-md mx-auto">
                            {filters.search
                                ? `Tidak ditemukan dokumen CV dengan kata kunci "${filters.search}".`
                                : 'Anda belum memiliki riwayat evaluasi CV. Unggah CV pertama Anda untuk memulai.'}
                        </p>
                        <div className="mt-4">
                            <Link
                                href="/analyzer"
                                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF]"
                            >
                                <Upload className="w-4 h-4" aria-hidden={true} />
                                <span>Buka CV Analyzer</span>
                            </Link>
                        </div>
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
