import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type IndicatorSpec = [name: string, unit: string, description?: string];

const groups: Array<{
  facultyCode: string;
  category: string;
  indicators: IndicatorSpec[];
}> = [
  { facultyCode: "Keuangan", category: "Keuangan", indicators: [
    ["Persentase pemenuhan target dan realisasi PNBP dan BLU", "%"],
    ["Jumlah Penerimaan PNBP", "Rp."],
    ["Jumlah Realisasi PNBP", "Rp."],
  ] },
  { facultyCode: "SPI", category: "Tata Kelola", indicators: [
    ["Persentase penyelesaian tindak lanjut hasil pemeriksaan", "%"],
  ] },
  { facultyCode: "UPT Ma'had", category: "Kemahasiswaan", indicators: [
    ["Jumlah mahasiswa yang mengikuti program peningkatan literasi kitab suci", "Orang"],
  ] },
  { facultyCode: "OK", category: "SDM", indicators: [
    ["Jumlah Dosen ASN", "Orang"],
    ["Jumlah Tenaga Kependidikan ASN", "Orang"],
    ["Jumlah tenaga kependidikan pada jenjang jabatan fungsional", "Orang"],
    ["Jumlah dosen berkualifikasi akademik S3", "Orang"],
    ["a. STEM (Science, Technology, Engineering, dan Mathematics)", "Orang", "Sub-rincian dari: Jumlah dosen berkualifikasi akademik S3"],
    ["b. Non STEM", "Orang", "Sub-rincian dari: Jumlah dosen berkualifikasi akademik S3"],
    ["Jumlah dosen yang menduduki jabatan lektor", "Orang"],
    ["Jumlah dosen yang menduduki jabatan lektor kepala", "Orang"],
    ["Jumlah dosen yang menduduki jabatan guru besar", "Orang"],
  ] },
  { facultyCode: "PLI", category: "Kerja Sama", indicators: [
    ["Jumlah izin orang asing yang direkomendasikan", "Orang"],
    ["Jumlah total permohonan izin orang asing", "Orang"],
  ] },
  { facultyCode: "Pasca", category: "Pendidikan", indicators: [
    ["Jumlah mahasiswa di luar kampus (MBKM)", "Orang"],
  ] },
  { facultyCode: "BIRO AAKK", category: "Kemahasiswaan", indicators: [
    ["Jumlah Total Mahasiswa Aktif Diploma", "Orang"],
    ["Jumlah Total Mahasiswa Aktif S1", "Orang"],
    ["Jumlah Total Mahasiswa Aktif S2", "Orang"],
    ["Jumlah Total Mahasiswa Aktif S3", "Orang"],
    ["Jumlah lulusan S1", "Orang"],
    ["Jumlah lulusan S2", "Orang"],
    ["Jumlah lulusan S3", "Orang"],
    ["Jumlah Mahasiswa Penerima Beasiswa (KIP)", "Orang"],
    ["Jumlah Mahasiswa Penerima Beasiswa (selain KIP)", "Orang"],
    ["Jumlah Kerjasama", "Kerja Sama"],
    ["Jumlah kerja sama aktif yang menghasilkan program peningkatan mutu", "Kerja Sama"],
    ["Jumlah kerja sama yang ditindaklanjuti dibidang Pendidikan dan pengajaran", "Kerja Sama"],
    ["Jumlah kerja sama yang ditindaklanjuti dibidang Penelitian dan publikasi", "Kerja Sama"],
    ["Jumlah kerja sama yang ditindaklanjuti dibidang Pengabdian kepada masyarakat", "Kerja Sama"],
    ["Jumlah kerja sama dalam rangka Pengembangan kurikulum bersama", "Kerja Sama"],
    ["Jumlah kerja sama dalam rangka Menyediakan program magang paling sedikit 1 (satu) semester penuh. Serta dapat melakukan kegiatan tridarma lainnya", "Kerja Sama"],
    ["Jumlah kerja sama dalam rangka Menyediakan kesempatan kerja", "Kerja Sama"],
    ["Jumlah kerja sama dalam rangka Mengisi kegiatan pembelajaran dengan dosen tamu praktisi serta dapat melakukan kegiatan tridarma lainnya", "Kerja Sama"],
  ] },
  { facultyCode: "LPM", category: "Akreditasi", indicators: [
    ["Nilai Skor Rata-Rata Akreditasi Program Studi", "Nilai"],
    ["Jumlah Total Program Studi D4", "Prodi"],
    ["Jumlah Total Program Studi S1", "Prodi"],
    ["Jumlah Total Program Studi S2", "Prodi"],
    ["Jumlah Total Program Studi S3", "Prodi"],
    ["Jumlah Program Studi Baru", "Prodi"],
    ["Jumlah prodi yang terpetakan berdasarkan keunggulannya", "Prodi"],
    ["Jumlah Total Program Studi Terakreditasi A/Unggul", "Prodi"],
    ["Jumlah Total Program Studi Terakreditasi B/Baik Sekali", "Prodi"],
    ["Jumlah Total Program Studi Terakreditasi C/Baik", "Prodi"],
    ["Jumlah Total Program Studi Belum Terakreditasi", "Prodi"],
    ["Jumlah prodi yang mengimplementasikan integrasi keilmuan", "Prodi"],
    ["Peringkat perguruan tinggi di Asia", "Peringkat"],
    ["Nilai sarana dan prasarana", "Nilai"],
    ["Nilai sarana dan prasarana Prodi", "Nilai"],
    ["Persentase fasilitas layanan pendidikan berbasis gender dan inklusif", "%"],
    ["Jumlah Mahasiswa Baru", "Orang"],
    ["Jumlah Daya Tampung (Kapasitas Ideal Jumlah Mahasiswa)", "Orang"],
    ["Jumlah peserta yang mendaftar dan mengikuti seleksi", "Orang"],
    ["Rata-rata masa tunggu lulusan pendidikan tinggi untuk mendapatkan pekerjaan", "bulan"],
    ["Jumlah lulusan S3, S2, S1 dan D4/D3/D2 yang berhasil mendapat pekerjaan", "Orang"],
    ["Jumlah lulusan S2, S1 dan D4/D3/D2 yang melanjutkan studi", "Orang"],
    ["Jumlah lulusan S3, S2, S1 dan D4/D3/D2 menjadi wiraswasta", "Orang"],
    ["Jumlah tenaga kerja lulusan bidang STEM", "Orang"],
    ["Jumlah lulusan yang mendapatkan sertifikasi kompetensi/profesi", "Orang"],
  ] },
  { facultyCode: "LP2M", category: "Penelitian", indicators: [
    ["Indeks keberagamaan mahasiswa Islam", "Nilai"],
    ["Jumlah keluaran penelitian yang mendapat rekognisi internasional", "penelitian"],
    ["Jumlah keluaran penelitian yang mendapat rekognisi nasional", "penelitian"],
    ["Jumlah keluaran penelitian yang digunakan oleh industri/ masyarakat/ pemerintah", "penelitian"],
    ["Rasio Outbound per Inbound mahasiswa", "Rasio"],
    ["Jumlah Outbound mahasiswa", "Orang"],
    ["Jumlah Inbound mahasiswa", "Orang"],
    ["Mahasiswa yang berkegiatan di luar program studi", "Orang"],
    ["Persentase publikasi ilmiah bereputasi internasional yang disitasi", "%"],
    ["Jumlah publikasi ilmiah bereputasi internasional yang disitasi", "publikasi"],
    ["Jumlah publikasi ilmiah bereputasi internasional", "publikasi"],
    ["Jumlah karya tulis ilmiah berorientasi SDGs yang terpublikasi di Jurnal Internasional bereputasi", "karya tulis"],
    ["Rasio produktifitas publikasi ilmiah dengan jumlah dosen", "Rasio"],
    ["Jumlah Paten Granted dari karya tulis ilmiah", "Jumlah"],
    ["Jumlah hasil riset dan inovasi yang dimanfaatkan DUDI/Masyarakat", "riset dan inovasi"],
    ["Jumlah Kegiatan Penelitian", "penelitian"],
    ["Jumlah Luaran Penelitian Mendapatkan Rekognisi Nasional Bereputasi", "penelitian"],
    ["Jumlah Luaran Penelitian Mendapatkan Rekognisi Internasional Bereputasi", "penelitian"],
    ["Jumlah Luaran Penelitian Diterapkan di Masyarakat", "penelitian"],
    ["Jumlah karya yang Mendapatkan HAKI", "HAKI"],
    ["Jumlah Kegiatan Pengabdian Kepada Masyarakat", "PKM"],
  ] },
];

export async function POST() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: faculties, error: facultyError } = await supabase
    .from("faculties")
    .select("id, code, status");
  if (facultyError) throw new Error(facultyError.message);

  const normalizeCode = (value: string) =>
    value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const facultyByCode = new Map(
    (faculties ?? []).map((faculty) => [
      normalizeCode(faculty.code),
      faculty,
    ]),
  );
  for (const group of groups) {
    const faculty = facultyByCode.get(normalizeCode(group.facultyCode));
    if (!faculty) throw new Error(`Unit "${group.facultyCode}" tidak ditemukan.`);
    if (faculty.status !== "Aktif") throw new Error(`Unit "${group.facultyCode}" tidak aktif.`);
  }

  let nextCodeNumber = 0;
  let codesOffset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("code")
      .range(codesOffset, codesOffset + 999);
    if (error) throw new Error(error.message);
    for (const item of data ?? []) {
      const match = /^IND-(\d+)$/i.exec(item.code ?? "");
      if (match) nextCodeNumber = Math.max(nextCodeNumber, Number(match[1]));
    }
    if (!data?.length || data.length < 1000) break;
    codesOffset += 1000;
  }

  const existingIndicators: Array<{
    name: string;
    unit: string | null;
    period: string | null;
    quarter: string | null;
  }> = [];
  let indicatorsOffset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("name, unit, period, quarter")
      .range(indicatorsOffset, indicatorsOffset + 999);
    if (error) throw new Error(error.message);
    existingIndicators.push(...(data ?? []));
    if (!data?.length || data.length < 1000) break;
    indicatorsOffset += 1000;
  }
  const existingKeys = new Set(
    (existingIndicators ?? []).map(
      (item) => `${item.period}|${item.quarter}|${item.name}|${item.unit ?? ""}`,
    ),
  );

  const years = ["2025", "2026", "2027", "2028", "2029"];
  const quarterEnds: Record<string, string> = {
    "1": "03-31",
    "2": "06-30",
    "3": "09-30",
    "4": "12-31",
  };
  let inserted = 0;
  let skipped = 0;

  for (const year of years) {
    for (const quarter of ["1", "2", "3", "4"]) {
      const rows: Array<Record<string, unknown>> = [];
      const facultyForRow: Array<{ facultyId: string; name: string }> = [];

      for (const group of groups) {
        const faculty = facultyByCode.get(normalizeCode(group.facultyCode))!;
        for (const [name, unit, description] of group.indicators) {
          const key = `${year}|${quarter}|${name}|${unit}`;
          if (existingKeys.has(key)) {
            skipped += 1;
            continue;
          }
          nextCodeNumber += 1;
          rows.push({
            code: `IND-${String(nextCodeNumber).padStart(3, "0")}`,
            name,
            description: description ?? null,
            category: group.category,
            target: null,
            unit,
            period: year,
            quarter,
            deadline: `${year}-${quarterEnds[quarter]}`,
          });
          facultyForRow.push({ facultyId: faculty.id, name });
          existingKeys.add(key);
        }
      }

      if (rows.length === 0) continue;
      const { data: created, error } = await supabase
        .from("indicators")
        .insert(rows)
        .select("id, name");
      if (error) throw new Error(error.message);

      const assignments = (created ?? []).flatMap((indicator) => {
        const faculty = facultyForRow.find((row) => row.name === indicator.name);
        return faculty
          ? [{ indicator_id: indicator.id, faculty_id: faculty.facultyId }]
          : [];
      });
      if (assignments.length) {
        const { error: assignmentError } = await supabase
          .from("indicator_assignments")
          .insert(assignments);
        if (assignmentError) throw new Error(assignmentError.message);
      }
      inserted += created?.length ?? 0;
    }
  }

  const specialKeys = new Set(
    groups.flatMap((group) =>
      years.flatMap((year) =>
        ["1", "2", "3", "4"].flatMap((quarter) =>
          group.indicators.map(
            ([name, unit]) => `${year}|${quarter}|${name}|${unit}`,
          ),
        ),
      ),
    ),
  );

  const candidates: Array<{
    id: string;
    name: string;
    unit: string | null;
    period: string | null;
    quarter: string | null;
    created_at: string | null;
  }> = [];
  let candidatesOffset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("id, name, unit, period, quarter, created_at")
      .range(candidatesOffset, candidatesOffset + 999);
    if (error) throw new Error(error.message);
    candidates.push(...(data ?? []));
    if (!data?.length || data.length < 1000) break;
    candidatesOffset += 1000;
  }

  const duplicateGroups = new Map<string, typeof candidates>();
  for (const candidate of candidates) {
    const key = `${candidate.period}|${candidate.quarter}|${candidate.name}|${candidate.unit ?? ""}`;
    if (specialKeys.has(key)) {
      const group = duplicateGroups.get(key) ?? [];
      group.push(candidate);
      duplicateGroups.set(key, group);
    }
  }

  let duplicatesRemoved = 0;
  for (const [key, items] of duplicateGroups) {
    if (items.length <= 1) continue;
    items.sort((a, b) =>
      (a.created_at ?? "").localeCompare(b.created_at ?? ""),
    );
    const duplicateIds = items.slice(1).map((item) => item.id);
    const { error } = await supabase
      .from("indicators")
      .delete()
      .in("id", duplicateIds);
    if (error) throw new Error(error.message);
    duplicatesRemoved += duplicateIds.length;
  }

  for (const group of groups) {
    const faculty = facultyByCode.get(normalizeCode(group.facultyCode))!;
    for (const year of years) {
      for (const quarter of ["1", "2", "3", "4"]) {
        for (const [name, unit] of group.indicators) {
          const { data: matches } = await supabase
            .from("indicators")
            .select("id")
            .eq("name", name)
            .eq("unit", unit)
            .eq("period", year)
            .eq("quarter", quarter)
            .limit(1);
          const keep = matches?.[0];
          if (!keep) continue;

          await supabase
            .from("indicator_assignments")
            .delete()
            .eq("indicator_id", keep.id);
          const { error: assignmentError } = await supabase
            .from("indicator_assignments")
            .upsert(
              { indicator_id: keep.id, faculty_id: faculty.id },
              { onConflict: "indicator_id,faculty_id" },
            );
          if (assignmentError) throw new Error(assignmentError.message);
        }
      }
    }
  }

  revalidatePath("/admin/indikator");

  return NextResponse.json({
    inserted,
    skipped,
    duplicatesRemoved,
    years,
    quarters: 4,
  });
}

export async function GET() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();
  const counts: Record<
    string,
    Record<string, number>
  > = {};

  for (const year of ["2025", "2026", "2027", "2028", "2029"]) {
    counts[year] = {};
    for (const quarter of ["1", "2", "3", "4"]) {
      const { count, error } = await supabase
        .from("indicators")
        .select("id", { count: "exact", head: true })
        .eq("period", year)
        .eq("quarter", quarter);
      if (error) throw new Error(error.message);
      counts[year][quarter] = count ?? 0;
    }
  }

  const allIndicators: Array<{
    period: string | null;
    deadline: string | null;
  }> = [];
  let offset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("period, deadline")
      .range(offset, offset + 999);
    if (error) throw new Error(error.message);
    allIndicators.push(...(data ?? []));
    if (!data?.length || data.length < 1000) break;
    offset += 1000;
  }

  const regexCounts: Record<string, number> = {};
  const periodSamples: Record<string, string[]> = {};
  for (const indicator of allIndicators) {
    const year =
      /\b(\d{4})\b/.exec(indicator.period ?? "")?.[1] ??
      /^(\d{4})/.exec(indicator.deadline ?? "")?.[1];
    if (year) regexCounts[year] = (regexCounts[year] ?? 0) + 1;
    if (year && /^202[789]$/.test(year)) {
      const period = indicator.period ?? "(kosong)";
      periodSamples[year] = [
        ...(periodSamples[year] ?? []).slice(0, 4),
        period,
      ];
    }
  }

  return NextResponse.json({ counts, regexCounts, periodSamples });
}
