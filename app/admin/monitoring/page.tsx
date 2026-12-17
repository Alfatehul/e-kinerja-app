import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StatusBadge from "@/components/StatusBadge";
import QuarterCardLink from "@/components/QuarterCardLink";
import { getIndicatorYear } from "@/lib/indicator-period";

const statusGroups = [
  {
    value: "diajukan",
    label: "Sudah diisi",
    status: "Diajukan",
    description: "Indikator yang sudah diajukan untuk diverifikasi.",
    color: "bg-[#EEF5F0] text-[#527160]",
  },
  {
    value: "diverifikasi",
    label: "Diverifikasi",
    status: "Diverifikasi",
    description: "Indikator yang sudah selesai diverifikasi.",
    color: "bg-[#EEF2F5] text-[#557083]",
  },
  {
    value: "perbaikan",
    label: "Perlu perbaikan",
    status: "Ditolak",
    description: "Indikator yang perlu diperbaiki dan diajukan ulang.",
    color: "bg-[#F5EEEE] text-[#86615D]",
  },
];
const fixedYears = ["2025", "2026", "2027", "2028", "2029"];
const assignmentPageSize = 1000;
const quarters = [
  { value: "1", label: "Triwulan I", months: "Januari – Maret", color: "bg-[#EEF5F0] text-[#527160]" },
  { value: "2", label: "Triwulan II", months: "April – Juni", color: "bg-[#F5F2E9] text-[#806F43]" },
  { value: "3", label: "Triwulan III", months: "Juli – September", color: "bg-[#EEF2F5] text-[#557083]" },
  { value: "4", label: "Triwulan IV", months: "Oktober – Desember", color: "bg-[#F5EEEE] text-[#86615D]" },
];

type MonitoringAssignment = {
  id: string;
  status: string;
  realization: number;
  realization_unit: string | null;
  indicators: {
    code: string;
    name: string;
    target: number;
    unit: string;
    quarter: string | null;
    period: string | null;
    deadline: string | null;
  } | null;
  faculties: { id: string; name: string } | null;
};

export default async function MonitoringPage({
  searchParams,
}: {
  searchParams: Promise<{
    group?: string;
    faculty_id?: string;
    year?: string;
    quarter?: string;
    q?: string;
  }>;
}) {
  const { group, faculty_id: facultyIdParam, year, quarter, q } = await searchParams;
  const query = q?.trim() ?? "";
  const selectedGroup = statusGroups.find((item) => item.value === group);
  const supabase = await createClient();
  const statusCounts = await Promise.all(
    statusGroups.map(async (item) => {
      const { count, error } = await supabase
        .from("indicator_assignments")
        .select("id", { count: "exact", head: true })
        .eq("status", item.status);
      return { value: item.value, count: count ?? 0, error };
    }),
  );
  const countError = statusCounts.find((item) => item.error)?.error ?? null;
  const countsByGroup = new Map(
    statusCounts.map((item) => [item.value, item.count]),
  );

  const rows: MonitoringAssignment[] = [];
  let queryError: Error | null = null;
  if (selectedGroup) {
    for (let offset = 0; ; offset += assignmentPageSize) {
      const { data, error } = await supabase
        .from("indicator_assignments")
        .select("*, indicators!inner(*), faculties!inner(*)")
        .eq("status", selectedGroup.status)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + assignmentPageSize - 1);
      if (error) {
        queryError = error;
        break;
      }

      const page = (data ?? []) as MonitoringAssignment[];
      rows.push(...page);
      if (page.length < assignmentPageSize) break;
    }
  }
  const groupRows = selectedGroup
    ? rows
    : [];
  const yearCounts = new Map<string, number>();
  for (const assignment of groupRows) {
    const assignmentYear = getIndicatorYear(
      assignment.indicators?.period ?? null,
      assignment.indicators?.deadline ?? null,
    );
    if (assignmentYear) {
      yearCounts.set(assignmentYear, (yearCounts.get(assignmentYear) ?? 0) + 1);
    }
  }
  const availableYears = [...new Set([...fixedYears, ...yearCounts.keys()])].sort(
    (a, b) => a.localeCompare(b),
  );
  const selectedYear =
    selectedGroup && year && availableYears.includes(year) ? year : "";
  const selectedQuarter =
    selectedYear && quarters.some((item) => item.value === quarter)
      ? quarter!
      : "";
  const quarterRows = groupRows.filter(
    (assignment) =>
      getIndicatorYear(
        assignment.indicators?.period ?? null,
        assignment.indicators?.deadline ?? null,
      ) === selectedYear &&
      assignment.indicators?.quarter === selectedQuarter,
  );
  const facultyOptions = [...new Map(
    quarterRows
      .filter((assignment) => assignment.faculties)
      .map((assignment) => [assignment.faculties!.id, assignment.faculties!] as const),
  ).values()].sort((a, b) => a.name.localeCompare(b.name));
  const selectedFaculty = facultyOptions.find(
    (faculty) => faculty.id === facultyIdParam,
  );
  const scopedRows = selectedFaculty
    ? quarterRows.filter(
        (assignment) => assignment.faculties?.id === selectedFaculty.id,
      )
    : [];
  const displayedRows = scopedRows.filter((assignment) => {
    const search = query.toLocaleLowerCase();
    const matchesQuery =
      !search ||
      assignment.indicators?.name.toLocaleLowerCase().includes(search) ||
      assignment.indicators?.code.toLocaleLowerCase().includes(search);
    return matchesQuery;
  });
  const paramsFor = (values: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
    }
    return params.toString();
  };
  const hrefFor = (values: Record<string, string | undefined>) => {
    const params = paramsFor(values);
    return `/admin/monitoring${params ? `?${params}` : ""}`;
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0B5B35]">
          Kinerja
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#17231D]">
          Monitoring &amp; Verifikasi
        </h1>
        <p className="mt-2 text-sm text-[#64736A]">
          Pantau capaian indikator dan lakukan verifikasi berdasarkan Fakultas
          atau Unit kerja.
        </p>
      </div>

      {(queryError || countError) && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Error: {(queryError ?? countError)?.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {selectedFaculty && (
          <Link
            href={hrefFor({
              group: selectedGroup?.value,
              year: selectedYear,
              quarter: selectedQuarter,
            })}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <span aria-hidden="true">←</span> Kembali ke pilih fakultas
          </Link>
        )}
        {selectedYear && selectedQuarter && !selectedFaculty && (
          <Link
            href={hrefFor({ group: selectedGroup?.value, year: selectedYear })}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <span aria-hidden="true">←</span> Kembali ke pilih triwulan
          </Link>
        )}
        {selectedYear && !selectedQuarter && (
          <Link
            href={hrefFor({ group: selectedGroup?.value })}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <span aria-hidden="true">←</span> Kembali ke pilih tahun
          </Link>
        )}
        {selectedGroup && !selectedYear && (
          <Link
            href="/admin/monitoring"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <span aria-hidden="true">←</span> Kembali ke pilihan status
          </Link>
        )}
      </div>

      {!selectedGroup && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#334A3C]">
              Pilih status indikator
            </h2>
            <p className="mt-1 text-xs text-[#849289]">
              Pilih kategori untuk melihat tahun, triwulan, dan fakultas.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statusGroups.map((item) => {
              const count = countsByGroup.get(item.value) ?? 0;
              return (
                <QuarterCardLink
                  key={item.value}
                  href={hrefFor({ group: item.value })}
                  className="group flex min-h-48 flex-col justify-between rounded-2xl border-2 border-[#CBD8CE] bg-white p-5 shadow-md transition-all duration-200 hover:-translate-y-1 hover:border-[#0B5B35] hover:bg-[#F8FBF8] hover:shadow-[0_16px_30px_rgba(11,91,53,0.18)] hover:ring-2 hover:ring-[#0B5B35]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5B35] sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-[#334A3C] sm:text-xl">
                        {item.label}
                      </p>
                      <p className="mt-2 text-sm leading-5 text-[#849289]">
                        {item.description}
                      </p>
                    </div>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold sm:h-14 sm:w-14 sm:text-lg ${item.color}`}>
                      {count}
                    </div>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-2 self-start rounded-lg bg-[#0B5B35] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#073B25] group-hover:shadow-md sm:text-sm">
                    Buka <span aria-hidden="true">→</span>
                  </span>
                </QuarterCardLink>
              );
            })}
          </div>
        </section>
      )}

      {selectedGroup && !selectedYear && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#334A3C]">
              Periode pelaporan · {selectedGroup.label}
            </h2>
            <p className="mt-1 text-xs text-[#849289]">
              Pilih tahun untuk melihat pilihan triwulan monitoring.
            </p>
          </div>
          <div className="grid min-h-[280px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {availableYears.map((item, index) => {
              const colors = [
                "bg-[#EEF5F0] text-[#527160]",
                "bg-[#F5F2E9] text-[#806F43]",
                "bg-[#EEF2F5] text-[#557083]",
              ];
              const count = yearCounts.get(item) ?? 0;
              return (
                <QuarterCardLink
                  key={item}
                  href={hrefFor({ group: selectedGroup.value, year: item })}
                  className="group flex min-h-48 flex-col justify-between border-2 border-[#CBD8CE] bg-white p-5 shadow-md transition-all duration-200 hover:-translate-y-1 hover:border-[#0B5B35] hover:bg-[#F8FBF8] hover:shadow-[0_16px_30px_rgba(11,91,53,0.18)] hover:ring-2 hover:ring-[#0B5B35]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5B35] sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-[#334A3C] sm:text-2xl">
                        Tahun {item}
                      </p>
                      <p className="mt-1 text-xs text-[#849289] sm:text-sm">
                        Periode indikator
                      </p>
                    </div>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold sm:h-14 sm:w-14 sm:text-lg ${colors[index % colors.length]}`}>
                      {item.slice(-2)}
                    </div>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-[#17231D] sm:text-4xl">
                      {count}
                    </p>
                    <p className="mt-1 text-xs text-[#849289] sm:text-sm">
                      indikator
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 self-start rounded-lg bg-[#0B5B35] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#073B25] group-hover:shadow-md sm:text-sm">
                      Buka <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </QuarterCardLink>
              );
            })}
          </div>
        </section>
      )}

      {selectedYear && !selectedQuarter && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#334A3C]">
              Periode pelaporan · Tahun {selectedYear}
            </h2>
            <p className="mt-1 text-xs text-[#849289]">
              Pilih triwulan untuk melihat fakultas atau unit kerja.
            </p>
          </div>
          <div className="grid min-h-[560px] grid-cols-2 grid-rows-2 gap-4 lg:min-h-[calc(100vh-20rem)]">
            {quarters.map((item) => {
              const count = rows.filter(
                (assignment) =>
                  assignment.status === selectedGroup?.status &&
                  getIndicatorYear(
                    assignment.indicators?.period ?? null,
                    assignment.indicators?.deadline ?? null,
                  ) === selectedYear &&
                  assignment.indicators?.quarter === item.value,
              ).length;
              return (
                <QuarterCardLink
                  key={item.value}
                  href={hrefFor({
                    group: selectedGroup?.value,
                    year: selectedYear,
                    quarter: item.value,
                  })}
                  className="group flex min-h-0 flex-col justify-between border-2 border-[#CBD8CE] bg-white p-5 shadow-md transition-all duration-200 hover:-translate-y-1 hover:border-[#0B5B35] hover:bg-[#F8FBF8] hover:shadow-[0_16px_30px_rgba(11,91,53,0.18)] hover:ring-2 hover:ring-[#0B5B35]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5B35] sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-[#334A3C] sm:text-2xl">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs text-[#849289] sm:text-sm">
                        {item.months}
                      </p>
                    </div>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold sm:h-14 sm:w-14 sm:text-lg ${item.color}`}>
                      Q{item.value}
                    </div>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-[#17231D] sm:text-4xl">
                      {count}
                    </p>
                    <p className="mt-1 text-xs text-[#849289] sm:text-sm">
                      indikator
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 self-start rounded-lg bg-[#0B5B35] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#073B25] group-hover:shadow-md sm:text-sm">
                      Buka <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </QuarterCardLink>
              );
            })}
          </div>
        </section>
      )}

      {selectedYear && selectedQuarter && !selectedFaculty && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#334A3C]">
              Fakultas / Unit · {quarters.find((item) => item.value === selectedQuarter)?.label} {selectedYear}
            </h2>
            <p className="mt-1 text-xs text-[#849289]">
              Pilih fakultas atau unit kerja untuk melihat indikator.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {facultyOptions.map((faculty, index) => {
              const colors = [
                "bg-[#EEF5F0] text-[#527160]",
                "bg-[#F5F2E9] text-[#806F43]",
                "bg-[#EEF2F5] text-[#557083]",
              ];
              const count = quarterRows.filter(
                (assignment) => assignment.faculties?.id === faculty.id,
              ).length;
              return (
                <QuarterCardLink
                  key={faculty.id}
                  href={hrefFor({
                      group: selectedGroup?.value,
                    year: selectedYear,
                    quarter: selectedQuarter,
                    faculty_id: faculty.id,
                  })}
                  className="group flex min-h-48 flex-col justify-between rounded-2xl border-2 border-[#CBD8CE] bg-white p-5 shadow-md transition-all duration-200 hover:-translate-y-1 hover:border-[#0B5B35] hover:bg-[#F8FBF8] hover:shadow-[0_16px_30px_rgba(11,91,53,0.18)] hover:ring-2 hover:ring-[#0B5B35]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5B35] sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-[#334A3C] sm:text-xl">
                        {faculty.name}
                      </p>
                      <p className="mt-1 text-xs text-[#849289] sm:text-sm">
                        Fakultas / Unit
                      </p>
                    </div>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold sm:h-14 sm:w-14 sm:text-lg ${colors[index % colors.length]}`}>
                      {faculty.name.slice(0, 2).toUpperCase()}
                    </div>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-[#17231D] sm:text-4xl">
                      {count}
                    </p>
                    <p className="mt-1 text-xs text-[#849289] sm:text-sm">
                      indikator
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 self-start rounded-lg bg-[#0B5B35] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#073B25] group-hover:shadow-md sm:text-sm">
                      Buka <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </QuarterCardLink>
              );
            })}
            {facultyOptions.length === 0 && (
              <p className="col-span-full rounded-2xl border border-dashed border-[#DCE6DF] bg-white px-5 py-12 text-center text-sm text-[#64736A]">
                Belum ada fakultas atau unit dengan indikator pada triwulan ini.
              </p>
            )}
          </div>
        </section>
      )}

      {selectedFaculty && (
        <>
          <form
            method="get"
            className="rounded-2xl border border-[#DCE6DF] bg-white p-4 shadow-sm"
          >
            <input type="hidden" name="year" value={selectedYear} />
            <input type="hidden" name="quarter" value={selectedQuarter} />
            <input type="hidden" name="faculty_id" value={selectedFaculty.id} />
            <input type="hidden" name="group" value={selectedGroup?.value ?? ""} />
            <label
              htmlFor="monitoring-query"
              className="mb-1.5 block text-xs font-semibold text-[#334A3C]"
            >
              Cari indikator
            </label>
            <div className="flex flex-wrap gap-3">
              <input
                id="monitoring-query"
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Cari nama atau kode indikator..."
                className="form-input min-w-0 flex-1"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0B5B35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#073B25]"
              >
                Cari
              </button>
              {query && (
                <Link
                  href={hrefFor({
                    group: selectedGroup?.value,
                    year: selectedYear,
                    quarter: selectedQuarter,
                    faculty_id: selectedFaculty.id,
                  })}
                  className="rounded-xl border border-[#DCE6DF] px-4 py-2.5 text-sm font-semibold text-[#64736A] hover:bg-[#F5F8F5]"
                >
                  Reset
                </Link>
              )}
            </div>
          </form>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#334A3C]">
                Daftar indikator · {selectedFaculty.name}
              </h2>
              <p className="text-xs text-[#849289]">
                {displayedRows.length} indikator ditampilkan · {selectedGroup?.label}
              </p>
            </div>
            {displayedRows.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {displayedRows.map((assignment) => (
                  <article
                    key={assignment.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#CBD8CE] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B5B35] hover:bg-[#F8FBF8] hover:shadow-[0_12px_24px_rgba(11,91,53,0.12)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#849289]">
                          {assignment.indicators?.code}
                        </p>
                        <StatusBadge status={assignment.status} />
                      </div>
                      <h3 className="mt-3 text-base font-bold leading-snug text-[#334A3C]">
                        {assignment.indicators?.name}
                      </h3>
                      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#F3F8F4] p-3">
                        <div>
                          <p className="text-[11px] font-semibold text-[#849289]">
                            Target
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#334A3C]">
                            {assignment.indicators?.target} {assignment.indicators?.unit}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-[#849289]">
                            Realisasi
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#334A3C]">
                            {assignment.realization} {assignment.realization_unit ?? assignment.indicators?.unit ?? ""}
                          </p>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`/admin/monitoring/${assignment.id}`}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B5B35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#073B25]"
                    >
                      Tinjau <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-[#DCE6DF] bg-white px-5 py-12 text-center text-sm text-[#64736A]">
                Tidak ada indikator yang cocok dengan status dan pencarian ini.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
