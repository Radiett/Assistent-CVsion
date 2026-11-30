import React from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import ScoreRing, { getScoreSemanticColor } from '@/Components/ScoreRing';
import {
    Briefcase,
    AlertCircle,
    CheckCircle2,
    Trash2,
    ShieldAlert,
    FileText,
    ExternalLink,
} from 'lucide-react';

interface JobMatchResult {
    overview?: string;
    matching_skills?: string[];
    missing_skills?: string[];
    relevant_experience?: string[];
    relevant_keywords?: string[];
    experience_gaps?: string[];
    recommendations?: string[];
}

interface ActiveJobMatch {
    id: number;
    job_title: string | null;
    company_name: string | null;
    required_skills: string | null;
    description: string | null;
    cv_analysis_id: number;
    cv_filename: string | null;
    match_score: number;
    result: JobMatchResult | null;
    created_at: string | null;
}

interface JobMatchingProps {
    completedAnalyses: Array<{
        id: number;
        filename: string;
        overall_score: number | null;
        completed_at: string | null;
    }>;
    recentMatches: Array<{
        id: number;
        job_title: string | null;
        company_name: string | null;
        cv_analysis_id: number;
        cv_filename: string | null;
        match_score: number;
        created_at: string | null;
    }>;
    activeMatch: ActiveJobMatch | null;
    geminiConfigured: boolean;
    dbError: string | null;
}

export default function JobMatching({
    completedAnalyses,
    recentMatches,
    activeMatch,
    geminiConfigured,
    dbError,
}: JobMatchingProps) {
    const { props } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>();

    const { data, setData, post, processing, errors } = useForm({
        cv_analysis_id: completedAnalyses[0]?.id ? String(completedAnalyses[0].id) : '',
        job_title: '',
        company_name: '',
        required_skills: '',
        description: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/job-matching');
    };

    const handleDeleteMatch = (id: number, title: string | null) => {
        if (
            !window.confirm(
                `Hapus hasil pencocokan untuk posisi "${title || 'Lowongan'}"?`
            )
        ) {
            return;
        }
        router.delete(`/job-matching/${id}`);
    };

    const matchingSkills = activeMatch?.result?.matching_skills ?? [];
    const missingSkills = activeMatch?.result?.missing_skills ?? [];
    const relevantExperience = activeMatch?.result?.relevant_experience ?? [];
    const experienceGaps = activeMatch?.result?.experience_gaps ?? [];

    return (
        <AppLayout
            badge="Simulasi Kualifikasi Karir"
            title="Job Description Matching Studio"
            subtitle="Bandingkan bukti pengalaman dan keahlian faktual pada CV Anda terhadap deskripsi lowongan pekerjaan spesifik."
        >
            {dbError && (
                <div
                    role="alert"
                    className="mb-6 bg-[#FEF2F2] border border-[#F87171] rounded-md p-4 flex items-start gap-3 text-[#991B1B]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm">{dbError}</p>
                </div>
            )}

            {!geminiConfigured && (
                <div
                    role="status"
                    className="mb-6 bg-[#FEF3C7] border border-[#F59E0B] rounded-md p-4 flex items-start gap-3 text-[#92400E]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-xs">
                        <strong>GEMINI_API_KEY belum dikonfigurasi di .env.</strong> Tambahkan kunci API Gemini Anda untuk menjalankan evaluasi pencocokan lowongan kerja.
                    </p>
                </div>
            )}

            {props.flash?.success && (
                <div
                    role="status"
                    className="mb-6 bg-[#F0FDF4] border border-[#86EFAC] rounded-md p-4 flex items-start gap-3 text-[#166534]"
                >
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm font-medium">{props.flash.success}</p>
                </div>
            )}

            {props.flash?.error && (
                <div
                    role="alert"
                    className="mb-6 bg-[#FEF2F2] border border-[#F87171] rounded-md p-4 flex items-start gap-3 text-[#991B1B]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm font-medium">{props.flash.error}</p>
                </div>
            )}

            {/* Active Job Match Showcase Dossier */}
            {activeMatch && (
                <section
                    aria-labelledby="match-result-heading"
                    className="mb-8 bg-white border border-[#CBD5E1] rounded-lg overflow-hidden"
                >
                    <div className="bg-[#0F172A] text-white p-6 sm:p-7">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                            <div className="lg:col-span-3 flex flex-col items-center justify-center bg-[#1E293B] border border-[#334155] rounded-lg p-4 text-center">
                                <span className="text-[11px] font-mono uppercase tracking-wider text-[#CBD5E1] mb-2">
                                    Job Match Score
                                </span>
                                <ScoreRing
                                    score={activeMatch.match_score}
                                    size={112}
                                    strokeWidth={10}
                                    theme="dark"
                                    label="Job Match Score"
                                />
                            </div>

                            <div className="lg:col-span-9 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                                    <div>
                                        <span className="text-xs font-mono text-[#93C5FD] block">
                                            Laporan Kecocokan Lowongan • #{activeMatch.id}
                                        </span>
                                        <h2
                                            id="match-result-heading"
                                            className="text-xl font-bold text-white mt-0.5"
                                        >
                                            {activeMatch.job_title}
                                            {activeMatch.company_name
                                                ? ` • ${activeMatch.company_name}`
                                                : ''}
                                        </h2>
                                    </div>
                                    <Link
                                        href={`/analyses/${activeMatch.cv_analysis_id}`}
                                        className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-2 min-h-[40px] rounded bg-[#1E293B] border border-[#334155] text-[#93C5FD] hover:text-white"
                                    >
                                        <span>CV: {activeMatch.cv_filename}</span>
                                        <ExternalLink className="w-3.5 h-3.5" aria-hidden={true} />
                                    </Link>
                                </div>

                                {activeMatch.result?.overview && (
                                    <p className="text-sm text-[#E2E8F0] leading-relaxed">
                                        {activeMatch.result.overview}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                            <div className="p-4 rounded-lg border border-[#86EFAC] bg-[#F0FDF4]">
                                <h3 className="font-bold text-[#166534] uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-[#86EFAC] pb-2">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden={true} />
                                    <span>
                                        Keahlian yang Cocok ({matchingSkills.length})
                                    </span>
                                </h3>
                                {matchingSkills.length > 0 ? (
                                    <ul className="space-y-2 text-[#1E293B]">
                                        {matchingSkills.map((skill, idx) => (
                                            <li
                                                key={idx}
                                                className="p-2.5 rounded bg-white border border-[#BBF7D0] font-medium"
                                            >
                                                {skill}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="p-3 rounded bg-white border border-[#BBF7D0] text-[#166534] leading-relaxed">
                                        Tidak ada keahlian teknis utama pada lowongan ini yang ditemukan secara eksplisit di CV kandidat. Tambahkan bukti keahlian terkait jika Anda memilikinya.
                                    </p>
                                )}
                            </div>

                            <div className="p-4 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2]">
                                <h3 className="font-bold text-[#991B1B] uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-[#FCA5A5] pb-2">
                                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden={true} />
                                    <span>
                                        Keahlian Belum Tercantum di CV ({missingSkills.length})
                                    </span>
                                </h3>
                                {missingSkills.length > 0 ? (
                                    <ul className="space-y-2 text-[#1E293B]">
                                        {missingSkills.map((skill, idx) => (
                                            <li
                                                key={idx}
                                                className="p-2.5 rounded bg-white border border-[#FECACA] font-medium"
                                            >
                                                {skill}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="p-3 rounded bg-white border border-[#FECACA] text-[#991B1B]">
                                        Seluruh keahlian utama yang diminta lowongan sudah tercantum di dalam CV.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                            <div className="p-4 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC]">
                                <h3 className="font-bold text-[#0F172A] uppercase tracking-wider mb-2.5 border-b border-[#CBD5E1] pb-2">
                                    Bukti Pengalaman yang Relevan
                                </h3>
                                {relevantExperience.length > 0 ? (
                                    <ul className="list-disc pl-4 space-y-1.5 text-[#1E293B] leading-relaxed">
                                        {relevantExperience.map((exp, idx) => (
                                            <li key={idx}>{exp}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-[#475569]">
                                        Belum ditemukan catatan pengalaman kerja yang secara langsung mendukung posisi ini.
                                    </p>
                                )}
                            </div>

                            <div className="p-4 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC]">
                                <h3 className="font-bold text-[#0F172A] uppercase tracking-wider mb-2.5 border-b border-[#CBD5E1] pb-2">
                                    Kesenjangan Pengalaman (Experience Gaps)
                                </h3>
                                {experienceGaps.length > 0 ? (
                                    <ul className="list-disc pl-4 space-y-1.5 text-[#1E293B] leading-relaxed">
                                        {experienceGaps.map((gap, idx) => (
                                            <li key={idx}>{gap}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-[#475569]">
                                        Tidak ditemukan kesenjangan pengalaman mayor terhadap persyaratan lowongan.
                                    </p>
                                )}
                            </div>
                        </div>

                        {(activeMatch.result?.relevant_keywords?.length ?? 0) > 0 && (
                            <div className="text-xs">
                                <h3 className="font-bold text-[#0F172A] uppercase tracking-wider mb-2">
                                    Kata Kunci Lowongan yang Terdeteksi di CV
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {activeMatch.result!.relevant_keywords!.map((kw, idx) => (
                                        <span
                                            key={idx}
                                            className="px-3 py-1 rounded bg-[#EFF6FF] border border-[#93C5FD] text-[#1E3A8A] font-mono font-semibold"
                                        >
                                            {kw}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {(activeMatch.result?.recommendations?.length ?? 0) > 0 && (
                            <div className="p-4 rounded-lg border border-[#93C5FD] bg-[#EFF6FF] text-xs">
                                <h3 className="font-bold text-[#1E3A8A] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                    <FileText className="w-4 h-4 shrink-0" aria-hidden={true} />
                                    <span>Rekomendasi Penyesuaian CV untuk Posisi Ini</span>
                                </h3>
                                <ul className="list-disc pl-4 space-y-1.5 text-[#1E293B] leading-relaxed">
                                    {activeMatch.result!.recommendations!.map((rec, idx) => (
                                        <li key={idx}>{rec}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7">
                    <section
                        aria-labelledby="job-form-heading"
                        className="bg-white border border-[#CBD5E1] rounded-lg p-6"
                    >
                        <h2
                            id="job-form-heading"
                            className="text-base font-bold text-[#0F172A] border-b border-[#CBD5E1] pb-4 mb-5"
                        >
                            Simulasi Kecocokan Lowongan Pekerjaan Baru
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="cv-analysis-select"
                                    className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                                >
                                    Pilih Hasil Analisis CV
                                </label>
                                <select
                                    id="cv-analysis-select"
                                    value={data.cv_analysis_id}
                                    disabled={processing}
                                    onChange={(e) =>
                                        setData('cv_analysis_id', e.target.value)
                                    }
                                    className="w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 min-h-[44px] text-sm font-medium text-[#0F172A]"
                                >
                                    <option value="">
                                        Pilih CV yang telah selesai dianalisis
                                    </option>
                                    {completedAnalyses.map((item) => (
                                        <option key={item.id} value={String(item.id)}>
                                            #{item.id} {item.filename} (Skor: {item.overall_score}/100)
                                        </option>
                                    ))}
                                </select>
                                {errors.cv_analysis_id && (
                                    <p className="text-xs text-[#B91C1C] mt-1">
                                        {errors.cv_analysis_id}
                                    </p>
                                )}
                                {completedAnalyses.length === 0 && (
                                    <p className="text-xs text-[#475569] mt-1.5">
                                        Belum ada CV yang selesai dianalisis.{' '}
                                        <Link
                                            href="/analyzer"
                                            className="text-[#1D4ED8] underline font-semibold"
                                        >
                                            Unggah CV di halaman Analyzer
                                        </Link>
                                        .
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="job-title-input"
                                        className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                                    >
                                        Job Title / Posisi (Wajib)
                                    </label>
                                    <input
                                        id="job-title-input"
                                        type="text"
                                        disabled={processing}
                                        value={data.job_title}
                                        onChange={(e) =>
                                            setData('job_title', e.target.value)
                                        }
                                        placeholder="Contoh: Backend Engineer (Laravel)"
                                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 min-h-[44px] text-sm text-[#0F172A]"
                                    />
                                    {errors.job_title && (
                                        <p className="text-xs text-[#B91C1C] mt-1">
                                            {errors.job_title}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="company-name-input"
                                        className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                                    >
                                        Nama Perusahaan (Opsional)
                                    </label>
                                    <input
                                        id="company-name-input"
                                        type="text"
                                        disabled={processing}
                                        value={data.company_name}
                                        onChange={(e) =>
                                            setData('company_name', e.target.value)
                                        }
                                        placeholder="Masukkan nama perusahaan tujuan"
                                        className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 min-h-[44px] text-sm text-[#0F172A]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="required-skills-input"
                                    className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                                >
                                    Keahlian Utama yang Dibutuhkan (Opsional)
                                </label>
                                <input
                                    id="required-skills-input"
                                    type="text"
                                    disabled={processing}
                                    value={data.required_skills}
                                    onChange={(e) =>
                                        setData('required_skills', e.target.value)
                                    }
                                    placeholder="Contoh: PHP 8.2, Laravel, MySQL, React, REST API"
                                    className="w-full rounded-md border border-[#CBD5E1] px-3.5 py-2.5 min-h-[44px] text-sm text-[#0F172A]"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="job-description-input"
                                    className="block text-xs font-bold text-[#1E293B] uppercase tracking-wider mb-1.5"
                                >
                                    Deskripsi Pekerjaan Lengkap (Wajib)
                                </label>
                                <textarea
                                    id="job-description-input"
                                    rows={6}
                                    disabled={processing}
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    placeholder="Tempelkan rincian tanggung jawab dan kualifikasi lowongan pekerjaan di sini..."
                                    className="w-full rounded-md border border-[#CBD5E1] p-3.5 text-sm text-[#0F172A]"
                                />
                                {errors.description && (
                                    <p className="text-xs text-[#B91C1C] mt-1">
                                        {errors.description}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-md bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60"
                            >
                                <Briefcase className="w-4 h-4" aria-hidden={true} />
                                <span>
                                    {processing
                                        ? 'Mengevaluasi Kecocokan CV...'
                                        : 'Jalankan Evaluasi Kecocokan CV'}
                                </span>
                            </button>
                        </form>
                    </section>
                </div>

                <div className="lg:col-span-5">
                    <section
                        aria-labelledby="recent-matches-heading"
                        className="bg-white border border-[#CBD5E1] rounded-lg p-6"
                    >
                        <h2
                            id="recent-matches-heading"
                            className="text-base font-bold text-[#0F172A] border-b border-[#CBD5E1] pb-4 mb-4"
                        >
                            Riwayat Pencocokan Pekerjaan ({recentMatches.length})
                        </h2>

                        {recentMatches.length > 0 ? (
                            <div className="space-y-3">
                                {recentMatches.map((m) => {
                                    const sem = getScoreSemanticColor(m.match_score);
                                    const isSelected = activeMatch?.id === m.id;
                                    return (
                                        <div
                                            key={m.id}
                                            className={`p-4 rounded-lg border transition-colors space-y-2.5 ${
                                                isSelected
                                                    ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                                                    : 'border-[#CBD5E1] bg-[#F8FAFC]'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <Link
                                                        href={`/job-matching?match_id=${m.id}`}
                                                        className="font-bold text-sm text-[#0F172A] hover:text-[#1D4ED8] underline"
                                                    >
                                                        {m.job_title}
                                                    </Link>
                                                    <p className="text-xs text-[#475569] mt-0.5">
                                                        {m.company_name || 'Tanpa nama perusahaan'} •{' '}
                                                        {m.cv_filename}
                                                    </p>
                                                    <p className="text-[11px] font-mono text-[#475569] mt-0.5">
                                                        {m.created_at}
                                                    </p>
                                                </div>
                                                <span
                                                    className={`font-mono font-bold text-sm px-2.5 py-1 rounded border ${sem.bg} ${sem.border} ${sem.text}`}
                                                >
                                                    {m.match_score}%
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-end gap-2">
                                                <Link
                                                    href={`/job-matching?match_id=${m.id}`}
                                                    className="px-3 py-2 min-h-[40px] inline-flex items-center rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF]"
                                                >
                                                    Tampilkan Rincian
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDeleteMatch(m.id, m.job_title)
                                                    }
                                                    className="px-3 py-2 min-h-[40px] inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-white text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                                                >
                                                    <Trash2
                                                        className="w-3.5 h-3.5"
                                                        aria-hidden={true}
                                                    />
                                                    <span>Hapus</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="py-8 text-center bg-[#F8FAFC] border border-dashed border-[#94A3B8] rounded-lg px-4">
                                <p className="text-xs text-[#475569]">
                                    Belum ada riwayat pencocokan deskripsi pekerjaan yang tersimpan.
                                </p>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
