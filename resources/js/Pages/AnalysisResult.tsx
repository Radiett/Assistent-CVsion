import React, { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import ScoreRing, { getScoreSemanticColor } from '@/Components/ScoreRing';
import {
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    FileText,
    ShieldAlert,
    ArrowLeft,
    Download,
    Copy,
    Check,
    Briefcase,
    Layers,
} from 'lucide-react';

interface RewriteItem {
    id: number;
    original_text: string | null;
    suggested_text: string | null;
    explanation: string;
}

interface CategoryResult {
    id: number;
    category_key: string;
    category_name: string;
    weight: number;
    score: number;
    interpretation: string | null;
    evaluation: string;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    rewrites: RewriteItem[];
}

interface AnalysisResultProps {
    analysis: {
        id: number;
        overall_score: number | null;
        interpretation: string | null;
        summary: string | null;
        analysis_status: 'pending' | 'extracting' | 'analyzing' | 'completed' | 'failed';
        ai_model: string | null;
        analysis_version: string;
        error_message: string | null;
        completed_at: string | null;
        created_at: string | null;
        has_report?: boolean;
        report_generated_at?: string | null;
        document: {
            id: number;
            original_filename: string;
            file_size_kb: number;
            extraction_status: string;
            extracted_preview: string | null;
        } | null;
        categories: CategoryResult[];
        ats: {
            score: number | null;
            interpretation: string | null;
            evaluation: string | null;
            issues: string[];
            recommendations: string[];
            technical_notes: string[];
        };
    };
}

export default function AnalysisResult({ analysis }: AnalysisResultProps) {
    const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>('all');
    const [copiedId, setCopiedId] = useState<number | null>(null);

    const isInProgress =
        analysis.analysis_status === 'pending' ||
        analysis.analysis_status === 'extracting' ||
        analysis.analysis_status === 'analyzing';

    useEffect(() => {
        if (!isInProgress) {
            return;
        }
        const timer = window.setInterval(() => {
            router.reload({ only: ['analysis'] });
        }, 3000);

        return () => window.clearInterval(timer);
    }, [isInProgress]);

    const handleCopyText = (id: number, text: string | null) => {
        if (!text) return;
        navigator.clipboard?.writeText(text);
        setCopiedId(id);
        window.setTimeout(() => setCopiedId(null), 2000);
    };

    const filteredCategories =
        selectedCategoryKey === 'all'
            ? analysis.categories
            : analysis.categories.filter((c) => c.category_key === selectedCategoryKey);

    const allStrengths = filteredCategories.flatMap((c) =>
        c.strengths.map((text) => ({ category: c.category_name, text }))
    );
    const allWeaknesses = filteredCategories.flatMap((c) =>
        c.weaknesses.map((text) => ({ category: c.category_name, text }))
    );
    const allRecommendations = filteredCategories.flatMap((c) =>
        c.recommendations.map((text) => ({
            category: c.category_name,
            score: c.score,
            text,
        }))
    );
    const allRewrites = analysis.categories.flatMap((c) =>
        c.rewrites.map((rw) => ({ category: c.category_name, ...rw }))
    );

    const priorityCategories = [...analysis.categories]
        .sort((a, b) => a.score - b.score)
        .slice(0, 3);

    return (
        <AppLayout
            badge={`Dossier Evaluasi #${analysis.id}`}
            title={
                analysis.document
                    ? analysis.document.original_filename
                    : `Laporan Analisis CV #${analysis.id}`
            }
            subtitle={
                analysis.document
                    ? `Ukuran dokumen: ${analysis.document.file_size_kb} KB • Model AI: ${analysis.ai_model} • Selesai: ${analysis.completed_at || 'Sedang diproses'}`
                    : 'Laporan Evaluasi CV Lengkap'
            }
            primaryAction={{
                label: 'Unggah CV Lain',
                href: '/analyzer',
            }}
            secondaryAction={
                analysis.analysis_status === 'completed' ? (
                    <a
                        href={`/analyses/${analysis.id}/report`}
                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#1E293B] transition-colors"
                    >
                        <Download className="w-4 h-4" aria-hidden={true} />
                        <span>Unduh Laporan PDF (A4)</span>
                    </a>
                ) : undefined
            }
        >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/analyzer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E3A8A] underline"
                >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Kembali ke Studio CV Analyzer</span>
                </Link>

                {analysis.analysis_status === 'completed' && (
                    <Link
                        href="/job-matching"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] bg-white px-3 py-2 min-h-[38px] rounded-md border border-[#CBD5E1] hover:bg-[#EFF6FF] hover:border-[#1D4ED8]"
                    >
                        <Briefcase className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden={true} />
                        <span>Uji CV Ini dengan Lowongan Pekerjaan</span>
                    </Link>
                )}
            </div>

            {/* Processing State */}
            {isInProgress && (
                <section
                    role="status"
                    aria-live="polite"
                    className="bg-white border border-[#93C5FD] rounded-xl p-6 mb-6"
                >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase px-2.5 py-1 rounded bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                                Status Antrean: {analysis.analysis_status}
                            </span>
                            <h2 className="text-base font-bold text-[#0F172A] pt-1">
                                Analisis AI Sedang Diproses di Background Queue
                            </h2>
                            <p className="text-xs text-[#475569] max-w-2xl leading-relaxed">
                                Sistem sedang mengekstrak struktur CV, memvalidasi skema JSON 8 kategori dengan Google Gemini ({analysis.ai_model}), dan menghitung skor tertimbang. Halaman ini memperbarui status otomatis setiap 3 detik.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => router.reload({ only: ['analysis'] })}
                            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF] shrink-0"
                        >
                            <RefreshCw className="w-4 h-4" aria-hidden={true} />
                            <span>Perbarui Status</span>
                        </button>
                    </div>
                </section>
            )}

            {/* Failed State */}
            {analysis.analysis_status === 'failed' && (
                <section
                    role="alert"
                    className="bg-[#FEF2F2] border border-[#F87171] rounded-xl p-6 mb-6 text-[#991B1B]"
                >
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                        <div className="space-y-2">
                            <h2 className="text-base font-bold">
                                Evaluasi CV Gagal Diselesaikan
                            </h2>
                            <p className="text-sm">
                                {analysis.error_message ||
                                    'Terjadi kesalahan saat menghubungi layanan Google Gemini API.'}
                            </p>
                            {analysis.document && (
                                <div className="pt-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                `/documents/${analysis.document!.id}/analyze`
                                            )
                                        }
                                        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#991B1B] text-white text-xs font-semibold hover:bg-[#7F1D1D]"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" aria-hidden={true} />
                                        <span>Jalankan Analisis Ulang</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* Completed Analysis Result Dossier (PRD 5.5) */}
            {analysis.analysis_status === 'completed' && (
                <div className="space-y-6">
                    {/* 1. Executive Dossier Score Banner */}
                    <section
                        aria-labelledby="overall-score-heading"
                        className="bg-[#0F172A] text-white rounded-xl border border-[#1E293B] p-6 sm:p-8"
                    >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                            <div className="lg:col-span-3 flex flex-col items-center justify-center bg-[#1E293B] border border-[#334155] rounded-xl p-5 text-center">
                                <span
                                    id="overall-score-heading"
                                    className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-3"
                                >
                                    Skor Akhir Tertimbang
                                </span>
                                <ScoreRing
                                    score={analysis.overall_score}
                                    size={132}
                                    strokeWidth={11}
                                    theme="dark"
                                    label="Skor Akhir Tertimbang"
                                />
                                <span className="mt-3 inline-block text-xs font-semibold px-3 py-1 rounded-md bg-[#1D4ED8] text-white border border-[#3B82F6]">
                                    {analysis.interpretation}
                                </span>
                            </div>

                            <div className="lg:col-span-9 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                                    <div>
                                        <span className="text-xs font-mono uppercase tracking-wider text-[#93C5FD]">
                                            Ringkasan Eksekutif AI
                                        </span>
                                        <h2 className="text-lg font-bold text-white mt-0.5">
                                            Evaluasi Menyeluruh Dokumen CV
                                        </h2>
                                    </div>
                                    <span className="text-xs font-mono text-[#94A3B8] bg-[#1E293B] px-3 py-1 rounded border border-[#334155]">
                                        Rubrik v{analysis.analysis_version}
                                    </span>
                                </div>

                                <p className="text-sm text-[#E2E8F0] leading-relaxed">
                                    {analysis.summary}
                                </p>

                                {/* Mini Category Score Pills inside Banner */}
                                <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                    {analysis.categories.slice(0, 4).map((cat) => (
                                        <div
                                            key={cat.category_key}
                                            className="p-2.5 rounded-lg bg-[#1E293B] border border-[#334155] flex items-center justify-between text-xs"
                                        >
                                            <span className="text-[#CBD5E1] truncate pr-2">
                                                {cat.category_name}
                                            </span>
                                            <span className="font-mono font-bold text-white shrink-0">
                                                {cat.score}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 2. 8-Category Rubric Matrix (8 cols) + Priority & ATS Sidebar (4 cols) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <section
                            aria-labelledby="category-breakdown-heading"
                            className="lg:col-span-8 bg-white border border-[#CBD5E1] rounded-xl p-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] pb-4 mb-5">
                                <div>
                                    <h2
                                        id="category-breakdown-heading"
                                        className="text-base font-bold text-[#0F172A]"
                                    >
                                        Rincian Evaluasi 8 Kategori Standar
                                    </h2>
                                    <p className="text-xs text-[#475569] mt-0.5">
                                        Skor masing-masing dimensi beserta bobot kontribusinya terhadap skor akhir
                                    </p>
                                </div>
                                <span className="text-xs font-mono text-[#475569] bg-[#F8FAFC] px-2.5 py-1 rounded border border-[#CBD5E1]">
                                    Total Bobot: 100%
                                </span>
                            </div>

                            <div className="space-y-4">
                                {analysis.categories.map((cat) => {
                                    const sem = getScoreSemanticColor(cat.score);
                                    return (
                                        <div
                                            key={cat.category_key}
                                            className="p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-white transition-colors space-y-2.5"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    <h3 className="text-sm font-bold text-[#0F172A]">
                                                        {cat.category_name}
                                                    </h3>
                                                    <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-white border border-[#CBD5E1] text-[#475569]">
                                                        Bobot {cat.weight}%
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${sem.bg} ${sem.border} ${sem.text}`}
                                                    >
                                                        {cat.interpretation}
                                                    </span>
                                                    <span className="text-base font-mono font-bold text-[#0F172A]">
                                                        {cat.score}/100
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="w-full h-2.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full ${sem.bar}`}
                                                    style={{ width: `${cat.score}%` }}
                                                />
                                            </div>

                                            <p className="text-xs text-[#1E293B] leading-relaxed pt-1">
                                                {cat.evaluation}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                        <div className="lg:col-span-4 space-y-6">
                            {/* Priority Improvements */}
                            <section
                                aria-labelledby="priority-heading"
                                className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                            >
                                <div className="border-b border-[#CBD5E1] pb-3 mb-4">
                                    <h2
                                        id="priority-heading"
                                        className="text-base font-bold text-[#0F172A]"
                                    >
                                        3 Prioritas Perbaikan Utama
                                    </h2>
                                    <p className="text-xs text-[#475569] mt-0.5">
                                        Fokuskan revisi CV Anda pada kategori dengan skor terendah ini:
                                    </p>
                                </div>
                                <ul className="space-y-3 text-xs">
                                    {priorityCategories.map((p, index) => {
                                        const sem = getScoreSemanticColor(p.score);
                                        return (
                                            <li
                                                key={p.category_key}
                                                className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] space-y-1.5"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="font-bold text-[#0F172A]">
                                                        #{index + 1} {p.category_name}
                                                    </span>
                                                    <span
                                                        className={`font-mono font-bold px-2 py-0.5 rounded border ${sem.bg} ${sem.border} ${sem.text}`}
                                                    >
                                                        {p.score}/100
                                                    </span>
                                                </div>
                                                {p.recommendations[0] ? (
                                                    <p className="text-[#475569] leading-relaxed">
                                                        {p.recommendations[0]}
                                                    </p>
                                                ) : (
                                                    <p className="text-[#475569] leading-relaxed">
                                                        {p.evaluation}
                                                    </p>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>

                            {/* Dedicated ATS Compatibility Diagnostic (PRD Section 7) */}
                            <section
                                aria-labelledby="ats-heading"
                                className="bg-white border border-[#CBD5E1] rounded-xl p-6 space-y-4"
                            >
                                <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-3">
                                    <div>
                                        <h2
                                            id="ats-heading"
                                            className="text-base font-bold text-[#0F172A]"
                                        >
                                            Diagnostik ATS
                                        </h2>
                                        <p className="text-xs text-[#475569]">
                                            Keterbacaan mesin parser
                                        </p>
                                    </div>
                                    <ScoreRing
                                        score={analysis.ats.score}
                                        size={68}
                                        strokeWidth={6}
                                        label="Skor ATS"
                                    />
                                </div>

                                {analysis.ats.technical_notes.length > 0 && (
                                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1]">
                                        <p className="text-xs font-bold text-[#0F172A] mb-1.5">
                                            Catatan Ekstraksi Teknis:
                                        </p>
                                        <ul className="space-y-1.5 text-xs text-[#475569]">
                                            {analysis.ats.technical_notes.map((note, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <CheckCircle2
                                                        className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5"
                                                        aria-hidden={true}
                                                    />
                                                    <span>{note}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {analysis.ats.issues.length > 0 && (
                                    <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA]">
                                        <p className="text-xs font-bold text-[#991B1B] mb-1.5">
                                            Kendala ATS Terdeteksi:
                                        </p>
                                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#991B1B]">
                                            {analysis.ats.issues.map((issue, idx) => (
                                                <li key={idx}>{issue}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {analysis.ats.recommendations.length > 0 && (
                                    <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]">
                                        <p className="text-xs font-bold text-[#1E3A8A] mb-1.5">
                                            Rekomendasi Optimasi ATS:
                                        </p>
                                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#1E293B]">
                                            {analysis.ats.recommendations.map((rec, idx) => (
                                                <li key={idx}>{rec}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>

                    {/* 3. Interactive Category Filter + Strengths, Weaknesses & Recommendations */}
                    <section
                        aria-labelledby="detailed-feedback-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6 space-y-5"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
                            <div>
                                <h2
                                    id="detailed-feedback-heading"
                                    className="text-base font-bold text-[#0F172A]"
                                >
                                    Inspeksi Kekuatan, Kelemahan & Rekomendasi
                                </h2>
                                <p className="text-xs text-[#475569] mt-0.5">
                                    Filter poin evaluasi berdasarkan kategori rubrik tertentu
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <label
                                    htmlFor="category-filter-select"
                                    className="text-xs font-semibold text-[#475569]"
                                >
                                    Filter Kategori:
                                </label>
                                <select
                                    id="category-filter-select"
                                    value={selectedCategoryKey}
                                    onChange={(e) => setSelectedCategoryKey(e.target.value)}
                                    className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 min-h-[40px] text-xs font-semibold text-[#0F172A]"
                                >
                                    <option value="all">
                                        Semua 8 Kategori ({analysis.categories.length})
                                    </option>
                                    {analysis.categories.map((c) => (
                                        <option key={c.category_key} value={c.category_key}>
                                            {c.category_name} ({c.score}/100)
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] p-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-[#166534] border-b border-[#86EFAC] pb-2.5 mb-3 flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4" aria-hidden={true} />
                                    <span>Kekuatan ({allStrengths.length})</span>
                                </h3>
                                <ul className="space-y-2.5 text-xs text-[#1E293B]">
                                    {allStrengths.map((item, idx) => (
                                        <li
                                            key={idx}
                                            className="p-3 rounded-lg bg-white border border-[#BBF7D0]"
                                        >
                                            <span className="font-bold block text-[#166534] mb-1">
                                                {item.category}
                                            </span>
                                            <span className="leading-relaxed">{item.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-[#991B1B] border-b border-[#FCA5A5] pb-2.5 mb-3 flex items-center gap-2">
                                    <ShieldAlert className="w-4 h-4" aria-hidden={true} />
                                    <span>Kelemahan ({allWeaknesses.length})</span>
                                </h3>
                                <ul className="space-y-2.5 text-xs text-[#1E293B]">
                                    {allWeaknesses.map((item, idx) => (
                                        <li
                                            key={idx}
                                            className="p-3 rounded-lg bg-white border border-[#FECACA]"
                                        >
                                            <span className="font-bold block text-[#991B1B] mb-1">
                                                {item.category}
                                            </span>
                                            <span className="leading-relaxed">{item.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="rounded-xl border border-[#93C5FD] bg-[#EFF6FF] p-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A] border-b border-[#93C5FD] pb-2.5 mb-3 flex items-center gap-2">
                                    <FileText className="w-4 h-4" aria-hidden={true} />
                                    <span>Rekomendasi ({allRecommendations.length})</span>
                                </h3>
                                <ul className="space-y-2.5 text-xs text-[#1E293B]">
                                    {allRecommendations.map((item, idx) => (
                                        <li
                                            key={idx}
                                            className="p-3 rounded-lg bg-white border border-[#BFDBFE]"
                                        >
                                            <span className="font-bold block text-[#1E3A8A] mb-1">
                                                {item.category}
                                            </span>
                                            <span className="leading-relaxed">{item.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* 4. AI Improvement Assistant: Before & After Studio with Copy Button (PRD Section 6) */}
                    {allRewrites.length > 0 && (
                        <section
                            aria-labelledby="rewrites-heading"
                            className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] pb-4 mb-5">
                                <div>
                                    <h2
                                        id="rewrites-heading"
                                        className="text-base font-bold text-[#0F172A]"
                                    >
                                        Studio Perbaikan Kalimat: Before & After
                                    </h2>
                                    <p className="text-xs text-[#475569] mt-0.5">
                                        Saran penulisan ulang berbasis fakta asli CV Anda. Klik tombol Salin untuk menyalin kalimat baru.
                                    </p>
                                </div>
                                <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                                    {allRewrites.length} Saran Rewrite
                                </span>
                            </div>

                            <div className="space-y-4">
                                {allRewrites.map((rw) => (
                                    <div
                                        key={rw.id}
                                        className="border border-[#CBD5E1] rounded-xl p-5 bg-[#F8FAFC] space-y-3.5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md bg-[#0F172A] text-white">
                                                <Layers className="w-3.5 h-3.5" aria-hidden={true} />
                                                <span>{rw.category}</span>
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCopyText(rw.id, rw.suggested_text)
                                                }
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF] hover:border-[#1D4ED8]"
                                            >
                                                {copiedId === rw.id ? (
                                                    <>
                                                        <Check
                                                            className="w-3.5 h-3.5 text-[#15803D]"
                                                            aria-hidden={true}
                                                        />
                                                        <span className="text-[#15803D]">
                                                            Tersalin!
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy
                                                            className="w-3.5 h-3.5 text-[#1D4ED8]"
                                                            aria-hidden={true}
                                                        />
                                                        <span>Salin Kalimat Baru</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                            <div className="p-4 rounded-lg bg-white border border-[#FCA5A5]">
                                                <p className="font-bold text-[#991B1B] uppercase tracking-wider mb-1.5">
                                                    Kalimat Asli di CV (Before)
                                                </p>
                                                <p className="text-[#1E293B] leading-relaxed">
                                                    {rw.original_text}
                                                </p>
                                            </div>
                                            <div className="p-4 rounded-lg bg-white border border-[#86EFAC]">
                                                <p className="font-bold text-[#166534] uppercase tracking-wider mb-1.5">
                                                    Saran Penulisan Ulang (After)
                                                </p>
                                                <p className="text-[#0F172A] font-medium leading-relaxed">
                                                    {rw.suggested_text}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-xs text-[#475569] bg-white px-3.5 py-2.5 rounded-lg border border-[#E2E8F0]">
                                            <strong className="text-[#0F172A]">
                                                Mengapa versi ini lebih efektif:
                                            </strong>{' '}
                                            {rw.explanation}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            )}
        </AppLayout>
    );
}
