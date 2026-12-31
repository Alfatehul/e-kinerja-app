import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function normalizeCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function POST() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: faculties, error: facultyError } = await supabase
    .from("faculties")
    .select("id, code, name, status");
  if (facultyError) throw new Error(facultyError.message);

  let aupk = (faculties ?? []).find(
    (faculty) =>
      normalizeCode(faculty.code) === "BIROAUPK" ||
      normalizeCode(faculty.code) === "AUPK",
  );
  if (!aupk) {
    const { data: created, error: createError } = await supabase
      .from("faculties")
      .insert({
        name: "Biro AUPK",
        code: "BIRO AUPK",
        status: "Aktif",
      })
      .select("id, code, name, status")
      .single();
    if (createError) throw new Error(createError.message);
    aupk = created;
  }
  if (aupk.status !== "Aktif") {
    throw new Error("Unit BIRO AUPK tidak aktif.");
  }

  const names = [
    "Persentase pemenuhan target dan realisasi PNBP dan BLU",
    "Jumlah Penerimaan PNBP",
    "Jumlah Realisasi PNBP",
    "Jumlah Dosen ASN",
    "Jumlah Tenaga Kependidikan ASN",
    "Jumlah tenaga kependidikan pada jenjang jabatan fungsional",
    "Jumlah dosen berkualifikasi akademik S3",
    "a. STEM (Science, Technology, Engineering, dan Mathematics)",
    "b. Non STEM",
    "Jumlah dosen yang menduduki jabatan lektor",
    "Jumlah dosen yang menduduki jabatan lektor kepala",
    "Jumlah dosen yang menduduki jabatan guru besar",
  ];

  const indicators: Array<{
    id: string;
    period: string | null;
    deadline: string | null;
  }> = [];
  let offset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("id, period, deadline")
      .in("name", names)
      .range(offset, offset + 999);
    if (error) throw new Error(error.message);
    indicators.push(...(data ?? []));
    if (!data?.length || data.length < 1000) break;
    offset += 1000;
  }

  const targetIndicatorIds = [
    ...new Set(
      indicators
        .filter((indicator) => {
          const year =
            /\b(\d{4})\b/.exec(indicator.period ?? "")?.[1] ??
            /^(\d{4})/.exec(indicator.deadline ?? "")?.[1];
          return year !== null && Number(year) >= 2025 && Number(year) <= 2029;
        })
        .map((item) => item.id),
    ),
  ];

  if (targetIndicatorIds.length === 0) {
    throw new Error("Tidak ada indikator OK/Keuangan untuk tahun 2025–2029.");
  }

  const assignments = targetIndicatorIds.map((indicatorId) => ({
    indicator_id: indicatorId,
    faculty_id: aupk.id,
  }));

  const { error: assignmentError } = await supabase
    .from("indicator_assignments")
    .upsert(assignments, {
      onConflict: "indicator_id,faculty_id",
      ignoreDuplicates: true,
    });
  if (assignmentError) throw new Error(assignmentError.message);

  revalidatePath("/admin/indikator");
  revalidatePath("/admin/fakultas-unit");

  return NextResponse.json({
    unit: "BIRO AUPK",
    sourceUnits: [
      "Bagian Organisasi dan Kepegawaian Biro AUPK",
      "Bagian Keuangan Biro AUPK",
    ],
    indicatorCount: targetIndicatorIds.length,
    years: "2025–2029",
  });
}

export async function GET() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: aupk, error: facultyError } = await supabase
    .from("faculties")
    .select("id")
    .or("code.eq.AUPK,code.eq.BIRO AUPK")
    .maybeSingle();
  if (facultyError) throw new Error(facultyError.message);
  if (!aupk) return NextResponse.json({ count: 0, found: false });

  const { count, error } = await supabase
    .from("indicator_assignments")
    .select("id", { count: "exact", head: true })
    .eq("faculty_id", aupk.id);
  if (error) throw new Error(error.message);

  return NextResponse.json({ count: count ?? 0, found: true });
}
