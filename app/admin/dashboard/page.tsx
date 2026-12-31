import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  DashboardPanel,
  DashboardStatCard,
  EmptyDashboardState,
} from "@/components/DashboardCard";
import DashboardAnnouncements, {
  type DashboardAnnouncement,
} from "@/components/DashboardAnnouncements";
import FacultyIndicatorTable, {
  type Faculty as DashboardFaculty,
  type FacultyAssignment,
} from "@/components/FacultyIndicatorTable";
import DashboardAchievementPanel, {
  type DashboardFacultyAchievement,
} from "@/components/DashboardAchievementPanel";
import IndicatorRealizationSummary, {
  type IndicatorRealizationGroup,
} from "@/components/IndicatorRealizationSummary";
import { getIndicatorYear } from "@/lib/indicator-period";

type Indicator = {
  id: string;
  target: number | null;
  deadline: string | null;
  code: string;
  name: string;
  unit: string | null;
  period: string | null;
  quarter: string | null;
};
type Assignment = {
  id: string;
  indicator_id: string;
  faculty_id: string;
  realization: number;
  realization_unit: string | null;
  status: string;
};

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const [
    { data: faculties },
    { data: dashboardFaculties, error: dashboardFacultyError },
    { data: dashboardAssignments, error: dashboardAssignmentError },
    { data: proposals },
    { data: revisions },
    { data: announcements },
    { data: facultyAchievements, error: facultyAchievementsError },
  ] = await Promise.all([
    supabase.from("faculties").select("id, name, code").eq("status", "Aktif"),
    supabase.from("faculties").select("id, name, code, status").order("name"),
    supabase
      .from("indicator_assignments")
      .select(
        "id, faculty_id, realization, status, document_link, indicators(id, code, name, category, target, unit, deadline)",
      )
      .order("created_at", { ascending: true }),
    supabase
      .from("budget_proposals")
      .select("id, status, number, program, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("budget_revisions")
      .select("id, status, number, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("announcements")
      .select("id, title, body, publish_date, pinned")
      .order("pinned", { ascending: false })
      .order("publish_date", { ascending: false })
      .limit(4),
    supabase.rpc("get_faculty_achievement_summary_filtered", {
      p_year: null,
      p_quarter: null,
    }),
  ]);
  if (facultyAchievementsError) {
    throw new Error(
      `Gagal memuat ringkasan capaian fakultas: ${facultyAchievementsError.message}`,
    );
  }

  const indicatorData: Indicator[] = [];
  let indicatorsOffset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("id, target, deadline, code, name, unit, period, quarter")
      .order("created_at", { ascending: true })
      .range(indicatorsOffset, indicatorsOffset + 999);
    if (error) {
      throw new Error(`Gagal memuat indikator: ${error.message}`);
    }
    indicatorData.push(...((data ?? []) as Indicator[]));
    if (!data?.length || data.length < 1000) break;
    indicatorsOffset += 1000;
  }

  const assignmentData: Assignment[] = [];
  let assignmentsOffset = 0;
  while (true) {
    const { data, error } = await supabase
      .from("indicator_assignments")
      .select(
        "id, indicator_id, faculty_id, realization, realization_unit, status",
      )
      .order("created_at", { ascending: true })
      .range(assignmentsOffset, assignmentsOffset + 999);
    if (error) {
      throw new Error(`Gagal memuat realisasi indikator: ${error.message}`);
    }
    assignmentData.push(...((data ?? []) as Assignment[]));
    if (!data?.length || data.length < 1000) break;
    assignmentsOffset += 1000;
  }

  const availableYears = [
    ...new Set(
      indicatorData
        .map((indicator) => getIndicatorYear(indicator.period, indicator.deadline))
        .filter((indicatorYear): indicatorYear is string => Boolean(indicatorYear)),
    ),
  ].sort((a, b) => b.localeCompare(a));
  const facultyDirectory = (dashboardFaculties ?? []) as DashboardFaculty[];
  const facultyCodeById = new Map(
    facultyDirectory.map((faculty) => [faculty.id, faculty.code]),
  );
  const facultyNameById = new Map(
    facultyDirectory.map((faculty) => [faculty.id, faculty.name]),
  );
  const facultyIndicatorAssignments = (dashboardAssignments ?? []).map(
    (assignment) => ({
      ...assignment,
      indicators: Array.isArray(assignment.indicators)
        ? (assignment.indicators[0] ?? null)
        : assignment.indicators,
    }),
  ) as FacultyAssignment[];
  const indicatorTotals = new Map<
    string,
    { facultyIds: Set<string>; realizationByUnit: Map<string, number> }
  >();
  for (const assignment of assignmentData) {
    if (assignment.status === "Belum Diisi") continue;

    const indicator = indicatorData.find(
      (item) => item.id === assignment.indicator_id,
    );
    if (!indicator) continue;

    const total = indicatorTotals.get(indicator.id) ?? {
      facultyIds: new Set<string>(),
      realizationByUnit: new Map<string, number>(),
    };
    const baseUnit = assignment.realization_unit?.trim() || indicator.unit || "";
    const isLpm =
      indicator.name.trim().toLowerCase() === "jumlah dosen bersertifikat" &&
      [
        facultyCodeById.get(assignment.faculty_id),
        facultyNameById.get(assignment.faculty_id),
      ].some((value) => value?.trim().toUpperCase() === "LPM");
    const unit = isLpm
      ? `${baseUnit}${baseUnit ? " " : ""}(LPM)`
      : baseUnit;
    total.facultyIds.add(assignment.faculty_id);
    total.realizationByUnit.set(
      unit,
      (total.realizationByUnit.get(unit) ?? 0) +
        Number(assignment.realization ?? 0),
    );
    indicatorTotals.set(indicator.id, total);
  }
  const indicatorSummary = indicatorData.flatMap((indicator) => {
    const total = indicatorTotals.get(indicator.id);
    return total
      ? [{
          year: getIndicatorYear(indicator.period, indicator.deadline) ?? null,
          indicator,
          ...total,
        }]
      : [];
  });
  const summaryGroups = new Map<string, IndicatorRealizationGroup>();
  for (const { year, indicator, facultyIds, realizationByUnit } of indicatorSummary) {
    const key = `${year ?? "unassigned"}|${indicator.quarter ?? "unassigned"}`;
    const group = summaryGroups.get(key) ?? {
      year,
      quarter: indicator.quarter,
      items: [],
    };
    group.items.push({
      id: indicator.id,
      name: indicator.name,
      facultyCount: facultyIds.size,
      realizationByUnit: [...realizationByUnit.entries()],
    });
    summaryGroups.set(key, group);
  }
  const quarterOrder = ["1", "2", "3", "4"];
  const quarterSummary = [...summaryGroups.values()]
    .map((group) => ({
      ...group,
      items: group.items.sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => {
      if (a.year !== b.year) {
        if (a.year == null) return 1;
        if (b.year == null) return -1;
        return b.year.localeCompare(a.year);
      }
      return (
        (a.quarter == null ? 4 : quarterOrder.indexOf(a.quarter)) -
        (b.quarter == null ? 4 : quarterOrder.indexOf(b.quarter))
      );
    });
  const pct = (realization: number, target: number | null) =>
    target == null
      ? realization > 0
        ? 100
        : 0
      : target > 0
        ? Math.min(100, Math.round((realization / target) * 1000) / 10)
        : 0;
  const totalIndicators = indicatorData.length;
  const avgCapaian =
    assignmentData.length > 0
      ? Math.round(
          (assignmentData.reduce((total, assignment) => {
            const indicator = indicatorData.find(
              (item) => item.id === assignment.indicator_id,
            );
            return (
              total + pct(assignment.realization ?? 0, indicator?.target ?? null)
            );
          }, 0) /
            assignmentData.length) *
            10,
        ) / 10
      : 0;
  const proposalCounts = ["Diajukan", "Disetujui", "Ditolak"].map((status) => ({
    status,
    count: (proposals ?? []).filter((proposal) => proposal.status === status)
      .length,
  }));
  const revisionWaiting = (revisions ?? []).filter(
    (revision) => revision.status === "Diajukan",
  ).length;
  const pendingProposals =
    proposalCounts.find((item) => item.status === "Diajukan")?.count ?? 0;
  const today = new Date();
  const deadlineSoon = indicatorData
    .filter((indicator) => indicator.deadline)
    .map((indicator) => ({
      ...indicator,
      days: Math.ceil(
        (new Date(indicator.deadline as string).getTime() - today.getTime()) /
          86400000,
      ),
    }))
    .filter((indicator) => indicator.days >= 0 && indicator.days <= 14)
    .sort((a, b) => a.days - b.days)
    .slice(0, 5);
  const facultyAchievementData = (
    (facultyAchievements ?? []) as DashboardFacultyAchievement[]
  ).map(
    (achievement) => ({
      ...achievement,
      assignment_count: Number(achievement.assignment_count),
      average_capaian: Number(achievement.average_capaian),
    }),
  ) as DashboardFacultyAchievement[];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0B5B35]">
          Ringkasan universitas
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">
          Dashboard Admin Biro
        </h1>
        <p className="text-sm text-[#64736A]">
          Pantau kesehatan kinerja, pengajuan, dan aktivitas seluruh unit kerja.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <DashboardStatCard
          label="Indikator aktif"
          value={totalIndicators}
          hint="Total indikator terdaftar"
        />
        <DashboardStatCard
          label="Capaian universitas"
          value={`${avgCapaian}%`}
          hint="Rata-rata seluruh assignment"
          accent="gold"
        />
        <DashboardStatCard
          label="Fakultas / unit"
          value={faculties?.length ?? 0}
          hint="Unit kerja aktif"
          accent="blue"
        />
        <DashboardStatCard
          label="Menunggu biro"
          value={pendingProposals}
          hint="Usulan anggaran diajukan"
          accent="red"
        />
        <DashboardStatCard
          label="Revisi masuk"
          value={revisionWaiting}
          hint="Perlu ditinjau"
          accent="gold"
        />
      </div>

      <DashboardAnnouncements
        announcements={(announcements ?? []) as DashboardAnnouncement[]}
        href="/admin/pengumuman"
      />

      <DashboardAchievementPanel
        years={availableYears}
        initialAchievements={facultyAchievementData}
      />

      <section id="fakultas-unit" className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0B5B35]">
            Organisasi
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#17231D]">
            Fakultas / Unit
          </h2>
          <p className="mt-2 text-sm text-[#64736A]">
            Lihat indikator yang ditugaskan, target, realisasi, dan status capaian
            setiap fakultas atau unit kerja.
          </p>
        </div>
        {(dashboardFacultyError || dashboardAssignmentError) && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Gagal memuat data fakultas atau indikator:{" "}
            {(dashboardFacultyError ?? dashboardAssignmentError)?.message}
          </p>
        )}
        <FacultyIndicatorTable
          faculties={facultyDirectory}
          assignments={facultyIndicatorAssignments}
        />
      </section>

      <DashboardPanel
        title="Total realisasi per indikator"
        description="Jumlah realisasi dipisahkan berdasarkan triwulan indikator"
      >
        {quarterSummary.length === 0 ? (
          <EmptyDashboardState>
            Belum ada realisasi indikator yang diisi.
          </EmptyDashboardState>
        ) : (
          <IndicatorRealizationSummary
            groups={quarterSummary}
            years={availableYears}
          />
        )}
      </DashboardPanel>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <DashboardPanel
          title="Status pengajuan"
          description="Distribusi status usulan anggaran terbaru"
          href="/admin/usulan-anggaran"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {proposalCounts.map((item) => (
              <Link
                key={item.status}
                href={`/admin/usulan-anggaran?status=${encodeURIComponent(item.status)}`}
                className="rounded-xl border border-[#E5EEE8] bg-[#F8FBF8] p-4 transition hover:border-[#B8D8C1]"
              >
                <p className="text-xs text-[#718078]">{item.status}</p>
                <p className="mt-2 text-2xl font-bold text-[#173B27]">
                  {item.count}
                </p>
              </Link>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-[#F7F4EA] px-4 py-3 text-xs text-[#80662E]">
            {revisionWaiting > 0
              ? `${revisionWaiting} usulan revisi menunggu pemeriksaan.`
              : "Tidak ada revisi yang menunggu pemeriksaan."}
          </div>
        </DashboardPanel>

        <DashboardPanel
          title="Deadline terdekat"
          description="Indikator yang perlu mendapat perhatian"
        >
          {deadlineSoon.length === 0 ? (
            <EmptyDashboardState>
              Tidak ada deadline dalam 14 hari ke depan.
            </EmptyDashboardState>
          ) : (
            <div className="flex flex-col gap-3">
              {deadlineSoon.map((indicator) => (
                <div
                  key={indicator.id}
                  className="flex items-start justify-between gap-3 border-b border-[#EDF2EE] pb-3 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#44534B]">
                      {indicator.name}
                    </p>
                  </div>
                  <span
                    className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${indicator.days <= 3 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}
                  >
                    {indicator.days === 0
                      ? "Hari ini"
                      : `${indicator.days} hari`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashboardPanel>
      </div>

    </div>
  );
}
