import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import IndicatorReport, { type IndicatorReportRow } from "@/components/IndicatorReport";
import { getIndicatorYear } from "@/lib/indicator-period";

type ReportAssignment = {
  realization: number | null;
  analysis: string | null;
  status: string | null;
  document_link: string | null;
  indicators: IndicatorData | IndicatorData[] | null;
};
type IndicatorData = {
  code: string;
  name: string;
  description: string | null;
  period: string | null;
  deadline: string | null;
  quarter: string | null;
  target: number | null;
  unit: string | null;
};

export default async function FacultyReportPage() {
  const session = await getCurrentProfile();
  const supabase = await createClient();
  const [{ data: assignments, error }, { data: faculty }] = await Promise.all([
    supabase
      .from("indicator_assignments")
      .select("realization, analysis, status, document_link, indicators!inner(code, name, description, period, deadline, quarter, target, unit)")
      .eq("faculty_id", session!.profile.faculty_id)
      .order("created_at", { ascending: true })
      .order("created_at", { ascending: true, referencedTable: "indicators" })
      .order("code", { ascending: true, referencedTable: "indicators" }),
    supabase
      .from("faculties")
      .select("name")
      .eq("id", session!.profile.faculty_id)
      .single(),
  ]);
  const rows = (assignments as ReportAssignment[] | null ?? []).flatMap((assignment) => {
    const indicator = Array.isArray(assignment.indicators) ? assignment.indicators[0] : assignment.indicators;
    return indicator ? [{
      code: indicator.code ?? "-",
      name: indicator.name ?? "-",
      description: indicator.description ?? null,
      facultyName: faculty?.name ?? "Fakultas Anda",
      year: getIndicatorYear(indicator.period, indicator.deadline) ?? null,
      quarter: indicator.quarter,
      target: indicator.target == null ? null : Number(indicator.target),
      realization: Number(assignment.realization ?? 0),
      unit: indicator.unit ?? "",
      status: assignment.status ?? "-",
      documentLink: assignment.document_link ?? null,
      analysis: assignment.analysis ?? null,
    }] : [];
  }) as IndicatorReportRow[];
  return error ? <p className="text-sm text-red-600">Gagal memuat laporan: {error.message}</p> : <IndicatorReport rows={rows} faculties={[]} canFilterFaculty={false} facultyName={faculty?.name ?? "Fakultas Anda"} showTarget={false} showAnalysis />;
}
