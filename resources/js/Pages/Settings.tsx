import React from 'react';
import { router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { CheckCircle2, AlertCircle, Shield, Database, Trash2 } from 'lucide-react';

interface SettingsProps {
    config: {
        gemini_configured: boolean;
        gemini_model: string;
        gemini_timeout: number;
        db_connection: string;
        db_database: string;
        db_connected: boolean;
        queue_connection: string;
        storage_disk: string;
    };
    storageCounts: {
        documents: number;
        analyses: number;
        reports?: number;
        job_matches?: number;
        usage_logs: number;
    };
    recentLogs?: Array<{
        id: number;
        feature_name: string;
        model_name: string;
        input_tokens: number;
        output_tokens: number;
        status: string;
        error_message: string | null;
        created_at: string | null;
    }>;
}

export default function Settings({
    config,
    storageCounts,
    recentLogs = [],
}: SettingsProps) {
    const { props } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>();

    const handlePurgeAll = () => {
        if (
            !window.confirm(
                'Apakah Anda yakin ingin menghapus SELURUH dokumen CV, hasil analisis, laporan PDF, dan log AI dari penyimpanan lokal?'
            )
        ) {
            return;
        }
        router.delete('/settings/purge');
    };

    return (
        <AppLayout
            title="Settings & System Status"
            subtitle="Status konfigurasi Google Gemini API, koneksi database MySQL, pengelolaan data lokal, dan log aktivitas AI."
        >
            {props.flash?.success && (
                <div
                    role="status"
                    className="mb-6 bg-[#F0FDF4] border border-[#86EFAC] rounded-md p-4 flex items-start gap-3 text-[#166534]"
                >
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
                    <p className="text-sm font-medium">{props.flash.success}</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-6">
                    <section
                        aria-labelledby="gemini-config-heading"
                        className="bg-white border border-[#CBD5E1] rounded-md p-6"
                    >
                        <h2
                            id="gemini-config-heading"
                            className="text-base font-semibold text-[#0F172A] border-b border-[#CBD5E1] pb-3 mb-4"
                        >
                            Konfigurasi Google Gemini API
                        </h2>

                        <dl className="divide-y divide-[#CBD5E1] text-sm">
                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">
                                    Status GEMINI_API_KEY
                                </dt>
                                <dd>
                                    {config.gemini_configured ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] text-xs font-medium">
                                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />
                                            Terkonfigurasi di .env
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-medium">
                                            <AlertCircle className="w-3.5 h-3.5" aria-hidden={true} />
                                            Belum Diisi di .env
                                        </span>
                                    )}
                                </dd>
                            </div>

                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">
                                    Model Aktif (GEMINI_MODEL)
                                </dt>
                                <dd className="font-mono text-xs bg-[#F8FAFC] px-2.5 py-1 rounded border border-[#CBD5E1] text-[#0F172A]">
                                    {config.gemini_model}
                                </dd>
                            </div>

                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">
                                    Batas Waktu Request (GEMINI_TIMEOUT)
                                </dt>
                                <dd className="font-mono text-xs text-[#0F172A]">
                                    {config.gemini_timeout} detik
                                </dd>
                            </div>
                        </dl>

                        <p className="text-xs text-[#475569] mt-4 bg-[#F8FAFC] p-3 rounded border border-[#CBD5E1]">
                            Demi keamanan sistem, API key hanya dibaca oleh backend Laravel melalui file <code>.env</code> dan tidak pernah dikirimkan ke frontend React.
                        </p>
                    </section>

                    <section
                        aria-labelledby="db-config-heading"
                        className="bg-white border border-[#CBD5E1] rounded-md p-6"
                    >
                        <div className="flex items-center gap-2 border-b border-[#CBD5E1] pb-3 mb-4">
                            <Database className="w-4 h-4 text-[#1D4ED8]" aria-hidden={true} />
                            <h2
                                id="db-config-heading"
                                className="text-base font-semibold text-[#0F172A]"
                            >
                                Infrastruktur & Penyimpanan Lokal
                            </h2>
                        </div>

                        <dl className="divide-y divide-[#CBD5E1] text-sm">
                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">Koneksi Database</dt>
                                <dd className="font-mono text-xs text-[#0F172A]">
                                    {config.db_connection} ({config.db_database})
                                </dd>
                            </div>
                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">Status MySQL</dt>
                                <dd>
                                    {config.db_connected ? (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />
                                            Terhubung
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
                                            <AlertCircle className="w-3.5 h-3.5" aria-hidden={true} />
                                            Tidak Terhubung
                                        </span>
                                    )}
                                </dd>
                            </div>
                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">Background Queue</dt>
                                <dd className="font-mono text-xs text-[#0F172A]">
                                    {config.queue_connection}
                                </dd>
                            </div>
                            <div className="py-3 flex items-center justify-between">
                                <dt className="font-medium text-[#1E293B]">Filesystem Disk</dt>
                                <dd className="font-mono text-xs text-[#0F172A]">
                                    {config.storage_disk} (Private Storage)
                                </dd>
                            </div>
                        </dl>
                    </section>

                    <section
                        aria-labelledby="ai-logs-heading"
                        className="bg-white border border-[#CBD5E1] rounded-md p-6"
                    >
                        <h2
                            id="ai-logs-heading"
                            className="text-base font-semibold text-[#0F172A] border-b border-[#CBD5E1] pb-3 mb-4"
                        >
                            Log Penggunaan AI Terbaru (ai_usage_logs)
                        </h2>

                        {recentLogs.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="border-b border-[#CBD5E1] text-[#475569] uppercase">
                                            <th className="py-2 pr-3">Fitur</th>
                                            <th className="py-2 px-2">Model</th>
                                            <th className="py-2 px-2">Token (In/Out)</th>
                                            <th className="py-2 px-2">Status</th>
                                            <th className="py-2 pl-2 text-right">Waktu</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#CBD5E1]">
                                        {recentLogs.map((log) => (
                                            <tr key={log.id}>
                                                <td className="py-2.5 pr-3 font-mono font-medium text-[#0F172A]">
                                                    {log.feature_name}
                                                </td>
                                                <td className="py-2.5 px-2 font-mono text-[#475569]">
                                                    {log.model_name}
                                                </td>
                                                <td className="py-2.5 px-2 font-mono">
                                                    {log.input_tokens} / {log.output_tokens}
                                                </td>
                                                <td className="py-2.5 px-2 font-mono">
                                                    {log.status}
                                                </td>
                                                <td className="py-2.5 pl-2 text-right text-[#475569]">
                                                    {log.created_at}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-xs text-[#475569]">
                                Belum ada catatan aktivitas panggilan Gemini API.
                            </p>
                        )}
                    </section>
                </div>

                <div className="lg:col-span-5 space-y-6">
                    <section
                        aria-labelledby="data-summary-heading"
                        className="bg-white border border-[#CBD5E1] rounded-md p-6"
                    >
                        <h2
                            id="data-summary-heading"
                            className="text-base font-semibold text-[#0F172A] border-b border-[#CBD5E1] pb-3 mb-4"
                        >
                            Manajemen Data Lokal
                        </h2>
                        <dl className="space-y-2.5 text-sm">
                            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded border border-[#CBD5E1]">
                                <dt className="text-[#1E293B]">Dokumen CV (cv_documents)</dt>
                                <dd className="font-mono font-bold text-[#0F172A]">
                                    {storageCounts.documents}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded border border-[#CBD5E1]">
                                <dt className="text-[#1E293B]">Sesi Analisis (cv_analyses)</dt>
                                <dd className="font-mono font-bold text-[#0F172A]">
                                    {storageCounts.analyses}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded border border-[#CBD5E1]">
                                <dt className="text-[#1E293B]">Laporan PDF (analysis_reports)</dt>
                                <dd className="font-mono font-bold text-[#0F172A]">
                                    {storageCounts.reports ?? 0}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded border border-[#CBD5E1]">
                                <dt className="text-[#1E293B]">Job Matches (job_matches)</dt>
                                <dd className="font-mono font-bold text-[#0F172A]">
                                    {storageCounts.job_matches ?? 0}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded border border-[#CBD5E1]">
                                <dt className="text-[#1E293B]">Log Penggunaan AI (ai_usage_logs)</dt>
                                <dd className="font-mono font-bold text-[#0F172A]">
                                    {storageCounts.usage_logs}
                                </dd>
                            </div>
                        </dl>

                        <div className="mt-5 pt-4 border-t border-[#CBD5E1]">
                            <button
                                type="button"
                                onClick={handlePurgeAll}
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                            >
                                <Trash2 className="w-4 h-4" aria-hidden={true} />
                                <span>Bersihkan Seluruh Data & File Lokal</span>
                            </button>
                        </div>
                    </section>

                    <section
                        aria-labelledby="privacy-heading"
                        className="bg-white border border-[#CBD5E1] rounded-md p-6"
                    >
                        <div className="flex items-center gap-2 border-b border-[#CBD5E1] pb-3 mb-3">
                            <Shield className="w-4 h-4 text-[#0F172A]" aria-hidden={true} />
                            <h2
                                id="privacy-heading"
                                className="text-base font-semibold text-[#0F172A]"
                            >
                                Keamanan & Privasi Lokal
                            </h2>
                        </div>
                        <ul className="space-y-2 text-xs text-[#475569] leading-relaxed list-disc pl-4">
                            <li>
                                Aplikasi berjalan khusus di <code>127.0.0.1:8000</code> untuk penggunaan personal single-user.
                            </li>
                            <li>
                                File PDF CV dan laporan evaluasi disimpan di dalam direktori privat Laravel dengan nama file unik.
                            </li>
                            <li>
                                Isi lengkap teks CV tidak pernah dicatat ke dalam file log aplikasi.
                            </li>
                        </ul>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
