"use client";

import { useState } from "react";
import { EmptyDashboardState } from "@/components/DashboardCard";

export type IndicatorRealizationGroup = {
  quarter: string | null;
  items: {
    id: string;
    code: string;
    name: string;
    facultyCount: number;
    realizationByUnit: [string, number][];
  }[];
};

function getQuarterLabel(quarter: string | null) {
  return {
    "1": "Triwulan I",
    "2": "Triwulan II",
    "3": "Triwulan III",
    "4": "Triwulan IV",
  }[quarter ?? ""] ?? "Triwulan belum ditetapkan";
}

export default function IndicatorRealizationSummary({
  groups,
}: {
  groups: IndicatorRealizationGroup[];
}) {
  const [quarter, setQuarter] = useState("all");
  const displayedGroups =
    quarter === "all"
      ? groups
      : groups.filter((group) => (group.quarter ?? "unassigned") === quarter);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex max-w-xs flex-col gap-1 text-xs font-semibold text-[#334A3C]">
        Pilih Triwulan
        <select
          value={quarter}
          onChange={(event) => setQuarter(event.target.value)}
          className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
        >
          <option value="all">Semua Triwulan</option>
          <option value="1">Triwulan I</option>
          <option value="2">Triwulan II</option>
          <option value="3">Triwulan III</option>
          <option value="4">Triwulan IV</option>
          <option value="unassigned">Belum ditetapkan</option>
        </select>
      </label>

      {displayedGroups.length === 0 ? (
        <EmptyDashboardState>
          Tidak ada realisasi untuk triwulan yang dipilih.
        </EmptyDashboardState>
      ) : (
        <div className="flex flex-col gap-6">
          {displayedGroups.map((group) => (
            <section key={group.quarter ?? "unassigned"}>
              <h3 className="mb-3 border-b border-[#E5EEE8] pb-2 text-sm font-bold text-[#334A3C]">
                {getQuarterLabel(group.quarter)}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs uppercase tracking-[0.08em] text-[#64736A]">
                    <tr>
                      <th className="px-3 py-3 font-bold">Indikator</th>
                      <th className="px-3 py-3 text-center font-bold">
                        Fakultas mengisi
                      </th>
                      <th className="px-3 py-3 text-right font-bold">
                        Total realisasi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-t border-[#E8EFEA]"
                      >
                        <td className="px-3 py-3">
                          <span className="font-bold text-[#0B5B35]">
                            {item.code}
                          </span>
                          <span className="text-[#44534B]">
                            {" "}
                            — {item.name}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center text-[#44534B]">
                          {item.facultyCount}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-[#173B27]">
                          {item.realizationByUnit
                            .map(
                              ([unit, value]) =>
                                `${new Intl.NumberFormat("id-ID").format(value)}${unit ? ` ${unit}` : ""}`,
                            )
                            .join(" + ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
