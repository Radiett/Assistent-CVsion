import React, { useRef, useState } from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { getScoreSemanticColor } from '@/Components/ScoreRing';
import {
    Upload,
    FileText,
    AlertCircle,
    CheckCircle2,
    Trash2,
    Play,
    ExternalLink,
    FileCheck,
    Cpu,
    BarChart3,
} from 'lucide-react';

interface AnalyzerDocument {
    id: number;
    original_filename: string;
    file_size_kb: number;
    extraction_status: string;
    extracted_char_count: number;
    extracted_preview: string | null;
    created_at: string | null;
    latest_analysis_id: number | null;
    latest_analysis_status: string | null;
    latest_analysis_score: number | null;
}

interface AnalyzerProps {
    documents: AnalyzerDocument[];
    rubricWeights: Array<{
        key: string;
        name: string;
        weight: number;
    }>;
    geminiConfigured: boolean;
    dbError: string | null;
}

const pipelineSteps = [
    {
        step: '01',
        title: 'Validasi & Simpan Privat',
        desc: 'Validasi header PDF <= 10 MB & simpan dengan nama UUID.',
        icon: FileCheck,
    },
    {
        step: '02',
        title: 'Ekstraksi Teks & Cek ATS',
        desc: 'Ekstrak teks lokal, deteksi PDF scan, email, telepon & heading.',
        icon: FileText,
    },
    {
        step: '03',
        title: 'Evaluasi 8 Rubrik AI',
        desc: 'Analisis mendalam oleh Google Gemini dengan proteksi injeksi.',
        icon: Cpu,
    },
    {
        step: '04',
        title: 'Skor Akhir Tertimbang',
        desc: 'Kalkulasi skor backend (0-100) & saran rewrite Before/After.',
        icon: BarChart3,
    },
];

export default function Analyzer({
    documents,
    rubricWeights,
    geminiConfigured,
    dbError,
}: AnalyzerProps) {
    const { props } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [clientError, setClientError] = useState<string | null>(null);
    const [processingDocId, setProcessingDocId] = useState<number | null>(null);

    const { data, setData, post, processing, progress, errors, reset } = useForm<{
        cv_file: File | null;
        start_analysis: boolean;
    }>({
        cv_file: null,
        start_analysis: true,
    });

    const validateAndSetFile = (file: File | null) => {
        setClientError(null);

        if (!file) {
            setData('cv_file', null);
            return;
        }

        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
            setClientError('Format dokumen tidak didukung. Harap pilih file PDF yang valid.');
            setData('cv_file', null);
            return;
        }

        const maxBytes = 10 * 1024 * 1024;
        if (file.size > maxBytes) {
            setClientError('Ukuran file melebihi batas maksimum 10 MB.');
            setData('cv_file', null);
            return;
        }

        setData('cv_file', file);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files?.[0] ?? null;
        validateAndSetFile(droppedFile);
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.cv_file) {
            setClientError('Silakan pilih file PDF CV terlebih dahulu.');
            return;
        }

        post('/analyzer/upload', {
            forceFormData: true,
            onSuccess: () => {
                reset('cv_file');
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    };

    const handleTriggerAnalysis = (docId: number) => {
        setProcessingDocId(docId);
        router.post(
            `/documents/${docId}/analyze`,
            {},
            {
                onFinish: () => setProcessingDocId(null),
            }
        );
    };

    const handleDeleteDocument = (docId: number, filename: string) => {
        if (
            !window.confirm(
                `Hapus dokumen "${filename}" beserta seluruh riwayat analisisnya dari penyimpanan lokal?`
            )
        ) {
            return;
        }

        router.delete(`/documents/${docId}`);
    };

    return (
        <AppLayout
            badge="Studio Evaluasi Dokumen"
            title="CV Analyzer & PDF Extractor"
            subtitle="Unggah dokumen CV berformat PDF (maks. 10 MB) untuk diekstrak secara lokal dan dievaluasi dengan Google Gemini API."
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

            {!geminiConfigured && (
                <div
                    role="status"
                    className="mb-6 bg-[#FEF3C7] border border-[#F59E0B] rounded-xl p-4 flex items-start gap-3 text-[#92400E]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <div className="text-xs leading-relaxed">
                        <p className="font-bold text-sm">
                            GEMINI_API_KEY Belum Dikonfigurasi
                        </p>
                        <p className="mt-0.5">
                            Anda tetap dapat mengunggah dan mengekstrak teks PDF CV sekarang. Untuk menjalankan penilaian AI dengan Gemini, tambahkan <code>GEMINI_API_KEY</code> pada file <code>.env</code>.
                        </p>
                    </div>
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

            {props.flash?.error && (
                <div
                    role="alert"
                    className="mb-6 bg-[#FEF2F2] border border-[#F87171] rounded-xl p-4 flex items-start gap-3 text-[#991B1B]"
                >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm font-medium">{props.flash.error}</p>
                </div>
            )}

            <section aria-label="Tahapan Pemrosesan CV" className="mb-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {pipelineSteps.map((s) => {
                        const Icon = s.icon;
                        return (
                            <div
                                key={s.step}
                                className="bg-white border border-[#CBD5E1] rounded-xl p-4 flex items-start gap-3.5"
                            >
                                <div className="w-9 h-9 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0 font-mono text-xs font-bold">
                                    {s.step}
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-1.5">
                                        <Icon
                                            className="w-3.5 h-3.5 text-[#1D4ED8]"
                                            aria-hidden={true}
                                        />
                                        <h2 className="text-xs font-bold text-[#0F172A]">
                                            {s.title}
                                        </h2>
                                    </div>
                                    <p className="text-[11px] text-[#475569] leading-relaxed">
                                        {s.desc}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-6">
                    <section
                        aria-labelledby="upload-panel-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                    >
                        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4 mb-5">
                            <div>
                                <h2
                                    id="upload-panel-heading"
                                    className="text-base font-bold text-[#0F172A]"
                                >
                                    Unggah Dokumen CV Baru (PDF)
                                </h2>
                                <p className="text-xs text-[#475569] mt-0.5">
                                    Batas ukuran maksimum 10 MB • Penyimpanan terisolasi lokal
                                </p>
                            </div>
                            <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                                Format: .PDF
                            </span>
                        </div>

                        <form onSubmit={handleFormSubmit} className="space-y-4">
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setIsDragging(true);
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                className={`border-2 border-dashed rounded-xl p-6 transition-colors ${
                                    isDragging
                                        ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                                        : 'border-[#94A3B8] bg-[#F8FAFC]'
                                }`}
                            >
                                <div className="flex flex-col items-center text-center mb-4">
                                    <div className="w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#1D4ED8] mb-2.5">
                                        <Upload className="w-5 h-5" aria-hidden={true} />
                                    </div>
                                    <label
                                        htmlFor="cv-pdf-input"
                                        className="text-sm font-bold text-[#0F172A]"
                                    >
                                        Tarik & Lepas File PDF CV ke Area Ini, atau Pilih File
                                    </label>
                                    <p className="text-xs text-[#475569] mt-1 max-w-md">
                                        Pastikan PDF memiliki teks yang dapat dipilih (bukan gambar hasil scan tanpa OCR).
                                    </p>
                                </div>

                                <input
                                    ref={fileInputRef}
                                    id="cv-pdf-input"
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    disabled={processing}
                                    onChange={(e) =>
                                        validateAndSetFile(e.target.files?.[0] ?? null)
                                    }
                                    className="block w-full text-xs text-[#1E293B] file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border file:border-[#CBD5E1] file:text-xs file:font-semibold file:bg-white file:text-[#0F172A] hover:file:bg-[#EFF6FF] border border-[#CBD5E1] rounded-lg p-2 bg-white"
                                />
                            </div>

                            {(clientError || errors.cv_file) && (
                                <div
                                    role="alert"
                                    className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#F87171] text-xs font-semibold text-[#991B1B]"
                                >
                                    {clientError || errors.cv_file}
                                </div>
                            )}

                            {data.cv_file && (
                                <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#93C5FD] flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                                            <FileText className="w-4 h-4" aria-hidden={true} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-[#0F172A] text-sm">
                                                {data.cv_file.name}
                                            </p>
                                            <p className="text-[#1E3A8A] font-mono mt-0.5">
                                                {(data.cv_file.size / 1024).toFixed(1)} KB • Lolos Validasi PDF
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => {
                                            setData('cv_file', null);
                                            setClientError(null);
                                            if (fileInputRef.current) {
                                                fileInputRef.current.value = '';
                                            }
                                        }}
                                        className="px-3 py-2 min-h-[40px] rounded-lg bg-white border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                                    >
                                        Batalkan
                                    </button>
                                </div>
                            )}

                            {progress && (
                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-semibold text-[#1E293B]">
                                        <span>Mengunggah dan mengekstrak teks PDF...</span>
                                        <span className="font-mono">{progress.percentage}%</span>
                                    </div>
                                    <div className="w-full h-2.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#1D4ED8]"
                                            style={{ width: `${progress.percentage}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1]">
                                <input
                                    id="start-analysis-checkbox"
                                    type="checkbox"
                                    checked={data.start_analysis}
                                    disabled={processing}
                                    onChange={(e) =>
                                        setData('start_analysis', e.target.checked)
                                    }
                                    className="w-4 h-4 rounded border-[#CBD5E1] text-[#1D4ED8]"
                                />
                                <label
                                    htmlFor="start-analysis-checkbox"
                                    className="text-xs font-semibold text-[#0F172A]"
                                >
                                    Langsung jalankan evaluasi 8 kategori dengan Google Gemini setelah ekstraksi selesai
                                </label>
                            </div>

                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:bg-[#1E3A8A] disabled:opacity-60"
                                >
                                    <Upload className="w-4 h-4" aria-hidden={true} />
                                    <span>
                                        {processing
                                            ? 'Memproses Dokumen PDF...'
                                            : data.start_analysis
                                              ? 'Unggah, Ekstrak & Analisis CV Sekarang'
                                              : 'Unggah & Ekstrak Teks PDF Saja'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </section>

                    <section
                        aria-labelledby="existing-docs-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                    >
                        <div className="flex items-center justify-between border-b border-[#CBD5E1] pb-4 mb-4">
                            <div>
                                <h2
                                    id="existing-docs-heading"
                                    className="text-base font-bold text-[#0F172A]"
                                >
                                    Repositori Dokumen CV Lokal ({documents.length})
                                </h2>
                                <p className="text-xs text-[#475569] mt-0.5">
                                    Dokumen yang sudah diekstrak dapat dianalisis ulang kapan saja
                                </p>
                            </div>
                        </div>

                        {documents.length > 0 ? (
                            <div className="space-y-4">
                                {documents.map((doc) => {
                                    const sem = getScoreSemanticColor(doc.latest_analysis_score);
                                    return (
                                        <div
                                            key={doc.id}
                                            className="p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-3"
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <div>
                                                    <p className="font-bold text-[#0F172A] text-sm">
                                                        {doc.original_filename}
                                                    </p>
                                                    <p className="text-xs text-[#475569] font-mono mt-0.5">
                                                        {doc.file_size_kb} KB •{' '}
                                                        {doc.extracted_char_count} karakter •{' '}
                                                        {doc.created_at}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`text-xs font-mono font-semibold px-2.5 py-1 rounded border ${
                                                            doc.extraction_status === 'completed'
                                                                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                                                                : doc.extraction_status === 'scanned_pdf'
                                                                  ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                                                                  : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                                                        }`}
                                                    >
                                                        {doc.extraction_status}
                                                    </span>
                                                </div>
                                            </div>

                                            {doc.extracted_preview && (
                                                <div className="p-3 rounded-lg bg-white border border-[#CBD5E1]">
                                                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#475569] block mb-1">
                                                        Cuplikan Teks Hasil Ekstraksi:
                                                    </span>
                                                    <p className="text-xs text-[#1E293B] font-mono line-clamp-2">
                                                        {doc.extracted_preview}
                                                    </p>
                                                </div>
                                            )}

                                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                                {doc.latest_analysis_id && (
                                                    <Link
                                                        href={`/analyses/${doc.latest_analysis_id}`}
                                                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border text-xs font-bold ${sem.bg} ${sem.border} ${sem.text}`}
                                                    >
                                                        <ExternalLink
                                                            className="w-3.5 h-3.5"
                                                            aria-hidden={true}
                                                        />
                                                        <span>
                                                            Buka Hasil ({doc.latest_analysis_status}
                                                            {doc.latest_analysis_score !== null
                                                                ? ` • Skor ${doc.latest_analysis_score}/100`
                                                                : ''}
                                                            )
                                                        </span>
                                                    </Link>
                                                )}

                                                {doc.extraction_status === 'completed' && (
                                                    <button
                                                        type="button"
                                                        disabled={processingDocId === doc.id}
                                                        onClick={() =>
                                                            handleTriggerAnalysis(doc.id)
                                                        }
                                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60"
                                                    >
                                                        <Play
                                                            className="w-3.5 h-3.5"
                                                            aria-hidden={true}
                                                        />
                                                        <span>
                                                            {processingDocId === doc.id
                                                                ? 'Menjadwalkan...'
                                                                : 'Analisis Ulang'}
                                                        </span>
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDeleteDocument(
                                                            doc.id,
                                                            doc.original_filename
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-lg border border-[#FECACA] bg-white text-[#991B1B] text-xs font-semibold hover:bg-[#FEF2F2] ml-auto"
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
                            <p className="text-xs text-[#475569] py-6 text-center bg-[#F8FAFC] rounded-lg border border-dashed border-[#94A3B8]">
                                Belum ada dokumen CV yang tersimpan di penyimpanan privat lokal.
                            </p>
                        )}
                    </section>
                </div>

                <div className="lg:col-span-5">
                    <section
                        aria-labelledby="rubric-criteria-heading"
                        className="bg-white border border-[#CBD5E1] rounded-xl p-6"
                    >
                        <div className="border-b border-[#CBD5E1] pb-4 mb-4">
                            <h2
                                id="rubric-criteria-heading"
                                className="text-base font-bold text-[#0F172A]"
                            >
                                Spesifikasi 8 Kategori Evaluasi (PRD 5.2)
                            </h2>
                            <p className="text-xs text-[#475569] mt-0.5">
                                Bobot kontribusi setiap kategori terhadap skor akhir (0-100):
                            </p>
                        </div>

                        <div className="space-y-3 text-xs">
                            {rubricWeights.map((item) => (
                                <div
                                    key={item.key}
                                    className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-[#0F172A]">
                                            {item.name}
                                        </span>
                                        <span className="font-mono font-bold text-[#1E3A8A] bg-[#EFF6FF] px-2 py-0.5 rounded border border-[#BFDBFE]">
                                            {item.weight}%
                                        </span>
                                    </div>
                                    <div className="w-full h-1.5 bg-[#CBD5E1] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#0F172A]"
                                            style={{ width: `${item.weight * 5}%` }}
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
