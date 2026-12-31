import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const descriptions = new Map<string, string>([
  [
    "Jumlah dosen yang berkegiatan tridarma di QS100 berdasarkan bidang ilmu",
    "Dosen yang berkegiatan tridarma di kampus luar negeri yang termasuk kampus QS100",
  ],
  [
    "Jumlah dosen yang berkegiatan tridarma di QS100 berdasarkan bidang ilmu (QS100 by subject)",
    "Dosen yang berkegiatan tridarma di kampus luar negeri yang termasuk kampus QS100",
  ],
  [
    "Jumlah dosen bersertifikat",
    "Dosen yang telah memperoleh sertifikasi kompetensi sebagai bukti peningkatan keterampilan, pengetahuan, atau keahlian sesuai bidang keahliannya. Sertifikasi ini dapat berupa sertifikat pelatihan, uji kompetensi, atau program pengembangan profesional lainnya yang diakui secara nasional/internasional.",
  ],
  [
    "Jumlah tenaga kependidikan bersertifikat",
    "Tenaga Kependidikan yang telah memperoleh sertifikasi kompetensi sebagai bukti peningkatan keterampilan, pengetahuan, atau keahlian sesuai bidang keahliannya. Sertifikasi ini dapat berupa sertifikat pelatihan, uji kompetensi, atau program pengembangan profesional lainnya yang diakui secara nasional/internasional.",
  ],
  [
    "Jumlah dosen yang menjadi narasumber Konferensi nasional maupun internasional",
    "Dosen yang berpartisipasi sebagai pembicara, pemakalah, atau panelis pada forum ilmiah tingkat nasional dan internasional.",
  ],
  [
    "Jumlah mahasiswa yang berkegiatan di luar program studi",
    "Mahasiswa yang mengikuti kegiatan atau program di luar kurikulum inti program studi mereka. Kegiatan ini bertujuan untuk mengembangkan kompetensi tambahan, soft skills, dan pengalaman di luar bidang keilmuan utama.",
  ],
  [
    "Nilai Skor Rata-Rata Akreditasi Program Studi",
    "Nilai skor rata-rata akreditasi program studi adalah nilai rata-rata dari seluruh program studi aktif pada periode penilaian tertentu, yang mencerminkan pencapaian standar mutu pendidikan tinggi (tidak termasuk prodi profesi)",
  ],
  [
    "Jumlah Program Studi Baru",
    "Total unit program studi baru yang berhasil didirikan, dibuka, dan memperoleh izin operasional resmi dari kementerian/lembaga berwenang dalam periode tahun 2026.",
  ],
  [
    "Jumlah prodi yang terpetakan berdasarkan keunggulannya",
    "Jumlah prodi yang terpetakan berdasarkan keunggulannya adalah banyaknya prodi yang telah diklasifikasikan menurut bidang atau capaian unggulan, seperti riset, inovasi, pengabdian masyarakat, tata kelola, dan mutu akademik.",
  ],
  [
    "Jumlah prodi yang mengimplementasikan integrasi keilmuan",
    "Jumlah program studi (prodi) di perguruan tinggi keagamaan yang telah menerapkan kurikulum, metode pembelajaran, atau penelitian berbasis integrasi keilmuan",
  ],
  [
    "Nilai sarana dan prasarana",
    "Skor hasil penilaian kualitas dan kecukupan sarana dan prasarana pendukung tridharma perguruan tinggi, berdasarkan instrumen penilaian yang ditetapkan",
  ],
  [
    "Nilai sarana dan prasarana Prodi",
    "Skor hasil asesmen mutu sarana dan prasarana pada program studi aktif, meliputi kecukupan terhadap kebutuhan pembelajaran/praktikum, kondisi dan kelayakan, keselamatan, aksesibilitas, pemanfaatan, serta pemeliharaan fasilitas pendukung tridharma. Penilaian dilakukan menggunakan instrumen dan bobot yang ditetapkan",
  ],
  [
    "Rata-rata masa tunggu lulusan pendidikan tinggi untuk mendapatkan pekerjaan",
    "Rata-rata waktu yang dibutuhkan lulusan sejak kelulusan hingga memperoleh pekerjaan pertama yang dibayar (formal/non-formal) lulusan tahun 2025",
  ],
  [
    "Jumlah lulusan S3, S2, S1 dan D4/D3/D2 yang berhasil mendapat pekerjaan",
    "Lulusan tahun 2025",
  ],
  [
    "Jumlah lulusan S2, S1 dan D4/D3/D2 yang melanjutkan studi",
    "Lulusan tahun 2025",
  ],
  [
    "Jumlah lulusan S3, S2, S1 dan D4/D3/D2 menjadi wiraswasta",
    "Lulusan tahun 2025",
  ],
  [
    "Indeks keberagamaan mahasiswa Islam",
    "Indeks Keberagamaan Mahasiswa adalah ukuran tingkat penghayatan dan pengamalan nilai-nilai keagamaan mahasiswa yang mencakup aspek keyakinan, ibadah, pengetahuan agama, dan perilaku sosial keagamaan.",
  ],
  [
    "Jumlah Outbound mahasiswa",
    "Jumlah mahasiswa yang mengikuti program mobilitas ke luar negeri",
  ],
  [
    "Jumlah Inbound mahasiswa",
    "Jumlah mahasiswa asing yang mengikuti program mobilitas ke dalam UIN Ar-Raniry Banda Aceh",
  ],
  [
    "Mahasiswa yang berkegiatan di luar program studi",
    "Mahasiswa yang mengikuti kegiatan atau program di luar kurikulum inti program studi mereka. Kegiatan ini bertujuan untuk mengembangkan kompetensi tambahan, soft skills, dan pengalaman di luar bidang keilmuan utama.",
  ],
  [
    "Persentase publikasi ilmiah bereputasi internasional yang disitasi",
    "Persentase artikel jurnal bereputasi internasional yang disitasi adalah proporsi artikel ilmiah yang dipublikasikan oleh dosen/peneliti PTK pada jurnal bereputasi internasional yang telah mendapat sitasi (citation) dari artikel lain dalam periode tertentu. Jurnal bereputasi internasional adalah jurnal yang terindeks dalam database internasional yang diakui seperti Scopus, Web of Science (WoS), atau database internasional lainnya yang memiliki sistem peer-review yang ketat. Sitasi adalah rujukan atau referensi yang dibuat oleh artikel lain terhadap artikel yang dimaksud, yang menunjukkan dampak dan kontribusi artikel tersebut terhadap perkembangan ilmu pengetahuan. Artikel yang disitasi menunjukkan kualitas, relevansi, dan pengaruh penelitian terhadap komunitas ilmiah internasional.",
  ],
]);

export async function POST() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();
  const indicators: Array<{
    id: string;
    name: string | null;
  }> = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("id, name")
      .range(offset, offset + 999);
    if (error) throw new Error(error.message);
    indicators.push(...(data ?? []));
    if (!data?.length || data.length < 1000) break;
    offset += 1000;
  }

  let updatedFilled = 0;
  let updatedEmpty = 0;

  for (const indicator of indicators) {
    const name = indicator.name?.trim() ?? "";
    const nextDescription = descriptions.get(name) ?? null;

    const { error } = await supabase
      .from("indicators")
      .update({ description: nextDescription })
      .eq("id", indicator.id);
    if (error) throw new Error(error.message);

    if (nextDescription) updatedFilled += 1;
    else updatedEmpty += 1;
  }

  revalidatePath("/admin/indikator");

  const needConfirmation = indicators
    .filter((indicator) =>
      indicator.name?.trim() ===
      "Jumlah dosen yang mempunyai pengalaman di luar kampus",
    )
    .length
    ? ["Jumlah dosen yang mempunyai pengalaman di luar kampus"]
    : [];

  return NextResponse.json({
    masterRowsUpdated: indicators.length,
    rowsWithDescription: updatedFilled,
    rowsCleared: updatedEmpty,
    needConfirmation,
  });
}

export async function GET() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();
  const indicators: Array<{
    id: string;
    name: string | null;
    description: string | null;
  }> = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("id, name, description")
      .range(offset, offset + 999);
    if (error) throw new Error(error.message);
    indicators.push(...(data ?? []));
    if (!data?.length || data.length < 1000) break;
    offset += 1000;
  }

  const emptyNames = [
    ...new Set(
      indicators
        .filter((indicator) => indicator.description == null)
        .map((indicator) => indicator.name?.trim())
        .filter((name): name is string => Boolean(name)),
    ),
  ].sort((a, b) => a.localeCompare(b));

  return NextResponse.json({
    emptyCount: emptyNames.length,
    emptyNames,
  });
}
