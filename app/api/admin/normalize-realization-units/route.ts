import { NextResponse } from "next/server";

import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const supabase = await createClient();

  const { data: ksIndicators, error: indicatorError } = await supabase
    .from("indicators")
    .select("id")
    .eq("unit", "KS");
  if (indicatorError) throw new Error(indicatorError.message);
  const ksIndicatorIds = new Set(
    (ksIndicators ?? []).map((indicator) => indicator.id),
  );
  if (ksIndicatorIds.size > 0) {
    const { error } = await supabase
      .from("indicators")
      .update({ unit: "Kerja Sama" })
      .in("id", [...ksIndicatorIds]);
    if (error) throw new Error(error.message);
  }

  const { data: faculties, error: facultyError } = await supabase
    .from("faculties")
    .select("id, code, name");
  if (facultyError) throw new Error(facultyError.message);

  const biroAakkFacultyIds = new Set(
    (faculties ?? [])
      .filter((faculty) =>
        [faculty.code, faculty.name].some(
          (value) => value?.trim().toUpperCase() === "BIRO AAKK",
        ),
      )
      .map((faculty) => faculty.id),
  );

  const biroAupkFacultyIds = new Set(
    (faculties ?? [])
      .filter((faculty) =>
        [faculty.code, faculty.name].some(
          (value) =>
            ["BIRO AUPK", "AUPK"].includes(value?.trim().toUpperCase() ?? ""),
        ),
      )
      .map((faculty) => faculty.id),
  );
  const { data: aupkIndicators, error: aupkIndicatorError } = await supabase
    .from("indicators")
    .select("id, name")
    .in("name", [
      "Jumlah Dosen",
      "Jumlah Tenaga Kependidikan",
      "Jumlah Dosen ASN",
      "Jumlah Tenaga Kependidikan ASN",
    ]);
  if (aupkIndicatorError) throw new Error(aupkIndicatorError.message);
  const aupkIndicatorIds = new Set(
    (aupkIndicators ?? []).map((indicator) => indicator.id),
  );
  let aupkIndicatorUpdatedCount = 0;
  let aupkAssignmentUpdatedCount = 0;
  for (const indicator of aupkIndicators ?? []) {
    const nextName =
      indicator.name === "Jumlah Dosen"
        ? "Jumlah Dosen ASN"
        : indicator.name === "Jumlah Tenaga Kependidikan"
          ? "Jumlah Tenaga Kependidikan ASN"
          : indicator.name;
    const { error } = await supabase
      .from("indicators")
      .update({ name: nextName, unit: "Orang" })
      .eq("id", indicator.id);
    if (error) throw new Error(error.message);
    aupkIndicatorUpdatedCount += 1;
  }

  if (biroAupkFacultyIds.size > 0 && aupkIndicatorIds.size > 0) {
    const { data: aupkAssignments, error: aupkAssignmentError } = await supabase
      .from("indicator_assignments")
      .select("id, indicator_id")
      .in("faculty_id", [...biroAupkFacultyIds]);
    if (aupkAssignmentError) throw new Error(aupkAssignmentError.message);

    const assignmentIds = (aupkAssignments ?? [])
      .filter((assignment) => aupkIndicatorIds.has(assignment.indicator_id))
      .map((assignment) => assignment.id);
    if (assignmentIds.length > 0) {
      const { error } = await supabase
        .from("indicator_assignments")
        .update({ realization_unit: "Orang" })
        .in("id", assignmentIds);
      if (error) throw new Error(error.message);
      aupkAssignmentUpdatedCount = assignmentIds.length;
    }
  }
  if (biroAakkFacultyIds.size === 0) {
    return NextResponse.json({
      updatedCount: 0,
      message: "Fakultas/unit Biro AAKK tidak ditemukan.",
    });
  }

  const assignments: Array<{
    id: string;
    faculty_id: string;
    realization_unit: string | null;
    indicators:
      | { unit: string | null }
      | Array<{ unit: string | null }>
      | null;
  }> = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("indicator_assignments")
      .select("id, faculty_id, realization_unit, indicators(unit)")
      .range(offset, offset + 999);
    if (error) throw new Error(error.message);

    assignments.push(...((data ?? []) as typeof assignments));
    if (!data?.length || data.length < 1000) break;
    offset += 1000;
  }

  const assignmentIds = assignments
    .filter((assignment) => {
      const indicator = Array.isArray(assignment.indicators)
        ? assignment.indicators[0]
        : assignment.indicators;
      return (
        (biroAakkFacultyIds.has(assignment.faculty_id) &&
          indicator?.unit?.trim().toUpperCase() === "KS" &&
          assignment.realization_unit?.trim().toLowerCase() === "judul") ||
        assignment.realization_unit?.trim().toUpperCase() === "KS"
      );
    })
    .map((assignment) => assignment.id);

  if (assignmentIds.length > 0) {
    const { error } = await supabase
      .from("indicator_assignments")
      .update({ realization_unit: "Kerja Sama" })
      .in("id", assignmentIds);
    if (error) throw new Error(error.message);
  }

  return NextResponse.json({
    updatedCount: assignmentIds.length,
    aupkIndicatorUpdatedCount,
    aupkAssignmentUpdatedCount,
  });
}
