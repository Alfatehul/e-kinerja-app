"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardPanel, EmptyDashboardState } from "@/components/DashboardCard";
import { getAchievementColor } from "@/lib/achievement-colors";

export type DashboardFacultyAchievement = {
  faculty_id: string;
  faculty_name: string;
  assignment_count: number;
  average_capaian: number;
};

export default function DashboardAchievementPanel({
  years,
  initialAchievements,
}: {
  years: string[];
  initialAchievements: DashboardFacultyAchievement[];
}) {
  const [year, setYear] = useState("");
  const [quarter, setQuarter] = useState("");
  const [achievements, setAchievements] = useState(initialAchievements);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!year && !quarter) return;

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (year) params.set("year", year);
    if (quarter) params.set("quarter", quarter);

    async function loadAchievements() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `/api/dashboard/faculty-achievements?${params.toString()}`,
          { signal: controller.signal },
        );
        const result = (await response.json()) as {
          achievements?: DashboardFacultyAchievement[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error ?? "Gagal memuat data capaian.");
        }
        setAchievements(result.achievements ?? []);
      } catch (caught) {
        if (caught instanceof Error && caught.name === "AbortError") return;
        setError(
          caught instanceof Error ? caught.message : "Gagal memuat data capaian.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadAchievements();
    return () => controller.abort();
  }, [initialAchievements, quarter, year]);

  const displayedAchievements =
    !year && !quarter ? initialAchievements : achievements;
  const chartData = displayedAchievements.map((faculty) => ({
    name: faculty.faculty_name,
    capaian: Number(faculty.average_capaian),
  }));

  return (
    <DashboardPanel
      title="Capaian setiap fakultas dan unit"
      description="Perbandingan rata-rata capaian indikator seluruh unit kerja aktif"
    >
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-[#E5EEE8] bg-[#F8FBF8] p-3">
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs font-semibold text-[#334A3C]">
          Tahun
          <select
            value={year}
            onChange={(event) => {
              const nextYear = event.target.value;
              setYear(nextYear);
              if (!nextYear && !quarter) {
                setError("");
                setLoading(false);
              }
            }}
            className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
          >
            <option value="">Semua tahun</option>
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs font-semibold text-[#334A3C]">
          Triwulan
          <select
            value={quarter}
            onChange={(event) => {
              const nextQuarter = event.target.value;
              setQuarter(nextQuarter);
              if (!year && !nextQuarter) {
                setError("");
                setLoading(false);
              }
            }}
            className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
          >
            <option value="">Semua triwulan</option>
            <option value="1">Triwulan I</option>
            <option value="2">Triwulan II</option>
            <option value="3">Triwulan III</option>
            <option value="4">Triwulan IV</option>
          </select>
        </label>
      </div>

      {error ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}
      <div aria-busy={loading} className={loading ? "opacity-60" : ""}>
        {displayedAchievements.length === 0 ? (
          <EmptyDashboardState>
            Belum ada data capaian fakultas atau unit.
          </EmptyDashboardState>
        ) : (
          <>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 6, right: 10, left: -18, bottom: 0 }}
                >
                  <CartesianGrid stroke="#E5EEE8" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#5B5A55" }}
                    axisLine={{ stroke: "#DCE6DF" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#5B5A55" }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12.5,
                      border: "1px solid #DCE6DF",
                      borderRadius: 12,
                    }}
                  />
                  <Bar dataKey="capaian" name="Capaian" radius={[4, 4, 0, 0]}>
                    {chartData.map((item) => (
                      <Cell
                        key={item.name}
                        fill={getAchievementColor(item.capaian).chart}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ol className="mt-5 grid gap-x-8 gap-y-5 border-t border-[#EDF2EE] pt-5 md:grid-cols-2">
              {displayedAchievements.map((faculty, index) => {
                const achievement = Number(faculty.average_capaian);
                const color = getAchievementColor(achievement);
                return (
                  <li key={faculty.faculty_id} className="min-w-0">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F3F8F4] text-xs font-bold text-[#64736A]">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#334A3C]">
                            {faculty.faculty_name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#849289]">
                            {faculty.assignment_count} indikator
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 text-sm font-bold ${color.text}`}>
                        {achievement}%
                      </span>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-[#E8EFEA]"
                      role="progressbar"
                      aria-label={`Capaian ${faculty.faculty_name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={achievement}
                    >
                      <div
                        className={`achievement-bar h-full rounded-full ${color.bar}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, achievement))}%`,
                          animationDelay: `${Math.min(index, 8) * 40}ms`,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </DashboardPanel>
  );
}
