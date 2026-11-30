<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Evaluasi CV #{{ $analysis->id }} - Asisstent CVsion</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 18mm 16mm 18mm 16mm;
        }
        body {
            font-family: DejaVu Sans, Arial, Helvetica, sans-serif;
            font-size: 10pt;
            line-height: 1.45;
            color: #1E293B;
            margin: 0;
            padding: 0;
        }
        .header-bar {
            background-color: #0F172A;
            color: #FFFFFF;
            padding: 16px 20px;
            border-radius: 4px;
            margin-bottom: 16px;
        }
        .header-title {
            font-size: 16pt;
            font-weight: bold;
            margin: 0 0 4px 0;
        }
        .header-subtitle {
            font-size: 9pt;
            color: #CBD5E1;
            margin: 0;
        }
        .section {
            margin-bottom: 16px;
            page-break-inside: avoid;
        }
        .section-title {
            font-size: 11pt;
            font-weight: bold;
            color: #0F172A;
            border-bottom: 1px solid #CBD5E1;
            padding-bottom: 5px;
            margin: 0 0 10px 0;
            text-transform: uppercase;
        }
        table.meta-table, table.rubric-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
        }
        table.meta-table td {
            padding: 6px 10px;
            border: 1px solid #CBD5E1;
            font-size: 9.5pt;
        }
        table.meta-table td.label {
            background-color: #F8FAFC;
            font-weight: bold;
            color: #0F172A;
            width: 32%;
        }
        .score-box {
            background-color: #EFF6FF;
            border: 1px solid #93C5FD;
            padding: 12px 16px;
            border-radius: 4px;
            margin-bottom: 12px;
        }
        .score-number {
            font-size: 22pt;
            font-weight: bold;
            color: #0F172A;
        }
        .score-label {
            font-size: 10pt;
            font-weight: bold;
            color: #1D4ED8;
        }
        table.rubric-table th {
            background-color: #0F172A;
            color: #FFFFFF;
            font-size: 9pt;
            text-align: left;
            padding: 7px 10px;
            border: 1px solid #0F172A;
        }
        table.rubric-table td {
            padding: 7px 10px;
            border: 1px solid #CBD5E1;
            font-size: 9pt;
            vertical-align: top;
        }
        .list-group {
            margin: 0;
            padding-left: 18px;
        }
        .list-group li {
            margin-bottom: 5px;
            font-size: 9.5pt;
        }
        .cat-tag {
            font-weight: bold;
            color: #0F172A;
        }
        .rewrite-card {
            border: 1px solid #CBD5E1;
            background-color: #F8FAFC;
            padding: 10px 12px;
            border-radius: 4px;
            margin-bottom: 10px;
            page-break-inside: avoid;
        }
        .footer {
            margin-top: 24px;
            padding-top: 8px;
            border-top: 1px solid #CBD5E1;
            font-size: 8.5pt;
            color: #475569;
            text-align: center;
        }
    </style>
</head>
<body>
    <!-- 1. Asisstent CVsion Branding -->
    <div class="header-bar">
        <div class="header-title">ASISSTENT CVsION</div>
        <div class="header-subtitle">Laporan Evaluasi Curriculum Vitae &amp; Kompatibilitas ATS (PRD v2.0.0)</div>
    </div>

    <!-- 2. CV Document Information & 10. Analysis Date -->
    <div class="section">
        <div class="section-title">1. Informasi Dokumen &amp; Sesi Analisis</div>
        <table class="meta-table">
            <tr>
                <td class="label">Nama File Dokumen CV</td>
                <td>{{ $document?->original_filename ?? 'Dokumen CV' }}</td>
            </tr>
            <tr>
                <td class="label">Ukuran File</td>
                <td>{{ $document ? round($document->file_size / 1024, 1) . ' KB' : '-' }}</td>
            </tr>
            <tr>
                <td class="label">Tanggal Analisis</td>
                <td>{{ $analysis->completed_at?->format('d M Y, H:i') ?? $analysis->created_at?->format('d M Y, H:i') }}</td>
            </tr>
            <tr>
                <td class="label">Model Evaluasi AI</td>
                <td>{{ $analysis->ai_model }} (Versi {{ $analysis->analysis_version }})</td>
            </tr>
        </table>
    </div>

    <!-- 3. Overall Score & 4. Score Interpretation -->
    <div class="section">
        <div class="section-title">2. Skor Akhir &amp; Ringkasan Eksekutif</div>
        <div class="score-box">
            <span class="score-number">{{ $overallScore }} / 100</span>
            &nbsp;&nbsp;|&nbsp;&nbsp;
            <span class="score-label">Interpretasi Rubrik: {{ $interpretation }}</span>
        </div>
        <p style="margin: 0 0 6px 0;">{{ $analysis->summary }}</p>
        <p style="margin: 0; font-size: 8.5pt; color: #475569;">
            Catatan: Skor akhir dihitung secara tertimbang dari 8 kategori standar. Label interpretasi menggambarkan kualitas dokumen CV terhadap rubrik evaluasi, bukan jaminan hasil rekrutmen.
        </p>
    </div>

    <!-- 5. Category Evaluation -->
    <div class="section">
        <div class="section-title">3. Rincian Evaluasi 8 Kategori</div>
        <table class="rubric-table">
            <thead>
                <tr>
                    <th style="width: 24%;">Kategori</th>
                    <th style="width: 10%;">Bobot</th>
                    <th style="width: 12%;">Skor</th>
                    <th style="width: 54%;">Evaluasi</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($categories as $cat)
                    <tr>
                        <td><strong>{{ $cat['name'] }}</strong></td>
                        <td>{{ $cat['weight'] }}%</td>
                        <td><strong>{{ $cat['score'] }}/100</strong><br><span style="font-size: 8pt; color: #475569;">{{ $cat['interpretation'] }}</span></td>
                        <td>{{ $cat['evaluation'] }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <!-- 6. Strengths -->
    <div class="section">
        <div class="section-title">4. Kekuatan Utama ({{ count($strengths) }})</div>
        @if (count($strengths) > 0)
            <ul class="list-group">
                @foreach ($strengths as $item)
                    <li><span class="cat-tag">[{{ $item['category'] }}]</span> {{ $item['text'] }}</li>
                @endforeach
            </ul>
        @else
            <p>Tidak ada catatan kekuatan spesifik.</p>
        @endif
    </div>

    <!-- 7. Weaknesses -->
    <div class="section">
        <div class="section-title">5. Kelemahan Teridentifikasi ({{ count($weaknesses) }})</div>
        @if (count($weaknesses) > 0)
            <ul class="list-group">
                @foreach ($weaknesses as $item)
                    <li><span class="cat-tag">[{{ $item['category'] }}]</span> {{ $item['text'] }}</li>
                @endforeach
            </ul>
        @else
            <p>Tidak ada catatan kelemahan spesifik.</p>
        @endif
    </div>

    <!-- 8. Recommendations -->
    <div class="section">
        <div class="section-title">6. Rekomendasi Perbaikan ({{ count($recommendations) }})</div>
        @if (count($recommendations) > 0)
            <ul class="list-group">
                @foreach ($recommendations as $item)
                    <li><span class="cat-tag">[{{ $item['category'] }}]</span> {{ $item['text'] }}</li>
                @endforeach
            </ul>
        @else
            <p>Tidak ada rekomendasi tambahan.</p>
        @endif
    </div>

    <!-- 9. ATS Compatibility -->
    <div class="section">
        <div class="section-title">7. Evaluasi Kompatibilitas ATS (Skor: {{ $ats['score'] }}/100)</div>
        @if (!empty($ats['evaluation']))
            <p style="margin-top: 0;">{{ $ats['evaluation'] }}</p>
        @endif

        @if (count($ats['technical_notes']) > 0)
            <p style="margin-bottom: 4px;"><strong>Catatan Ekstraksi Teknis:</strong></p>
            <ul class="list-group">
                @foreach ($ats['technical_notes'] as $note)
                    <li>{{ $note }}</li>
                @endforeach
            </ul>
        @endif

        @if (count($ats['issues']) > 0)
            <p style="margin-bottom: 4px; margin-top: 8px;"><strong>Masalah Terdeteksi:</strong></p>
            <ul class="list-group">
                @foreach ($ats['issues'] as $issue)
                    <li>{{ $issue }}</li>
                @endforeach
            </ul>
        @endif

        @if (count($ats['recommendations']) > 0)
            <p style="margin-bottom: 4px; margin-top: 8px;"><strong>Saran Optimasi ATS:</strong></p>
            <ul class="list-group">
                @foreach ($ats['recommendations'] as $rec)
                    <li>{{ $rec }}</li>
                @endforeach
            </ul>
        @endif
    </div>

    @if (count($rewrites) > 0)
        <div class="section">
            <div class="section-title">8. Saran Penulisan Ulang (Before &amp; After)</div>
            @foreach ($rewrites as $rw)
                <div class="rewrite-card">
                    <div style="font-weight: bold; margin-bottom: 4px;">Kategori: {{ $rw['category'] }}</div>
                    <div style="margin-bottom: 4px;"><strong>Kalimat Asli:</strong> {{ $rw['original_text'] }}</div>
                    <div style="margin-bottom: 4px;"><strong>Saran Perbaikan:</strong> {{ $rw['suggested_text'] }}</div>
                    <div style="font-size: 8.5pt; color: #475569;"><strong>Penjelasan:</strong> {{ $rw['explanation'] }}</div>
                </div>
            @endforeach
        </div>
    @endif

    <div class="footer">
        Diekspor dari data analisis lokal Asisstent CVsion pada {{ $generatedAt }}
    </div>
</body>
</html>
