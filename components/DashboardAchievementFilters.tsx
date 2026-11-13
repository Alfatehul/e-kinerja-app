export default function DashboardAchievementFilters({
  action,
  years,
  selectedYear,
  selectedQuarter,
}: {
  action: string;
  years: string[];
  selectedYear: string;
  selectedQuarter: string;
}) {
  return (
    <form
      action={action}
      method="get"
      className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-[#E5EEE8] bg-[#F8FBF8] p-3"
    >
      <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs font-semibold text-[#334A3C]">
        Tahun
        <select
          name="year"
          defaultValue={selectedYear}
          className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
        >
          <option value="">Semua tahun</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs font-semibold text-[#334A3C]">
        Triwulan
        <select
          name="quarter"
          defaultValue={selectedQuarter}
          className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
        >
          <option value="">Semua triwulan</option>
          <option value="1">Triwulan I</option>
          <option value="2">Triwulan II</option>
          <option value="3">Triwulan III</option>
          <option value="4">Triwulan IV</option>
        </select>
      </label>
      <button
        type="submit"
        className="rounded-lg bg-[#0B5B35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#073B25]"
      >
        Terapkan
      </button>
    </form>
  );
}
