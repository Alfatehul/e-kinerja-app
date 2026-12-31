"use client";

import { useState } from "react";
import * as XLSX from "xlsx-js-style";
import { EmptyDashboardState } from "@/components/DashboardCard";

export type IndicatorRealizationGroup = {
  year: string | null;
  quarter: string | null;
  items: {
    id: string;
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
  years,
}: {
  groups: IndicatorRealizationGroup[];
  years: string[];
}) {
  const [year, setYear] = useState("all");
  const [quarter, setQuarter] = useState("all");
  const displayedGroups = groups.filter(
    (group) =>
      (year === "all" ||
        (year === "unassigned"
          ? group.year == null
          : group.year === year)) &&
      (quarter === "all" ||
        (quarter === "unassigned"
          ? group.quarter == null
          : group.quarter === quarter)),
  );

  function formatRealization(item: IndicatorRealizationGroup["items"][number]) {
    if (item.name.trim().toLowerCase() === "jumlah dosen bersertifikat") {
      const lpmEntries = item.realizationByUnit.filter(([unit]) =>
        unit.includes("(LPM)"),
      );
      const otherEntries = item.realizationByUnit.filter(
        ([unit]) => !unit.includes("(LPM)"),
      );
      const lpmValue = lpmEntries.reduce(
        (total, [, value]) => total + value,
        0,
      );
      const otherValue = otherEntries.reduce(
        (total, [, value]) => total + value,
        0,
      );
      const unit =
        lpmEntries[0]?.[0].replace(/\s*\(LPM\)$/, "") ||
        otherEntries[0]?.[0] ||
        "";
      const formatValue = (value: number) =>
        `${new Intl.NumberFormat("id-ID").format(value)}${unit ? ` ${unit}` : ""}`;

      return `Total: ${formatValue(lpmValue + otherValue)} · LPM: ${formatValue(lpmValue)} · Selain LPM: ${formatValue(otherValue)}`;
    }

    return item.realizationByUnit
      .map(([unit, value]) => {
        const formattedValue = new Intl.NumberFormat("id-ID").format(value);
        if (unit.endsWith("(LPM)")) {
          return `LPM: ${formattedValue} ${unit.replace(/\s*\(LPM\)$/, "")}`.trim();
        }
        return `${formattedValue}${unit ? ` ${unit}` : ""}`;
      })
      .join(" + ");
  }

  function exportToExcel() {
    const selectedYear =
      year === "all" ? "Semua tahun" : year === "unassigned" ? "Tanpa tahun" : year;
    const selectedQuarter =
      quarter === "all"
        ? "Semua triwulan"
        : quarter === "unassigned"
          ? "Triwulan belum ditetapkan"
          : getQuarterLabel(quarter);
    const headerRow = 5;
    const firstDataRow = headerRow + 1;
    const rows = [
      ["UNIVERSITAS ISLAM NEGERI AR-RANIRY"],
      ["DASHBOARD ADMIN · TOTAL REALISASI PER INDIKATOR"],
      [`Periode laporan: ${selectedYear}  |  ${selectedQuarter}`],
      [`Dicetak: ${new Date().toLocaleString("id-ID")}`],
      [],
      ["Tahun", "Triwulan", "Indikator", "Fakultas mengisi", "Total realisasi"],
      ...displayedGroups.flatMap((group) =>
        group.items.map((item) => [
          group.year ?? "Belum ditetapkan",
          getQuarterLabel(group.quarter),
          item.name,
          item.facultyCount,
          formatRealization(item),
        ]),
      ),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet["!cols"] = [
      { wch: 13 },
      { wch: 28 },
      { wch: 68 },
      { wch: 22 },
      { wch: 38 },
    ];
    worksheet["!rows"] = [
      { hpt: 28 },
      { hpt: 24 },
      { hpt: 21 },
      { hpt: 19 },
      { hpt: 8 },
      { hpt: 26 },
      ...displayedGroups.flatMap((group) =>
        group.items.map(() => ({ hpt: 24 })),
      ),
    ];
    worksheet["!merges"] = [0, 1, 2, 3].map((row) => ({
      s: { r: row, c: 0 },
      e: { r: row, c: 4 },
    }));

    const border = {
      top: { style: "thin", color: { rgb: "DCE6DF" } },
      bottom: { style: "thin", color: { rgb: "DCE6DF" } },
      left: { style: "thin", color: { rgb: "DCE6DF" } },
      right: { style: "thin", color: { rgb: "DCE6DF" } },
    };
    const dataRowCount = displayedGroups.reduce(
      (total, group) => total + group.items.length,
      0,
    );
    const lastDataRow = firstDataRow + dataRowCount - 1;
    for (let row = 0; row <= lastDataRow; row += 1) {
      for (let column = 0; column < 5; column += 1) {
        const address = XLSX.utils.encode_cell({ r: row, c: column });
        if (!worksheet[address]) {
          worksheet[address] = { t: "s", v: "" };
        }
        const cell = worksheet[address];
        if (!cell) continue;

        if (row === 0 || row === 1) {
          cell.s = {
            fill: { fgColor: { rgb: row === 0 ? "0B5B35" : "073B25" } },
            font: {
              name: "Aptos Display",
              sz: row === 0 ? 15 : 12,
              bold: true,
              color: { rgb: "FFFFFF" },
            },
            alignment: { horizontal: "center", vertical: "center" },
            ...(row === 1
              ? {
                  border: {
                    bottom: {
                      style: "medium",
                      color: { rgb: "C49A45" },
                    },
                  },
                }
              : {}),
          };
        } else if (row === 2 || row === 3) {
          cell.s = {
            fill: { fgColor: { rgb: "F3F8F4" } },
            font: {
              name: "Aptos",
              sz: row === 2 ? 10 : 9,
              color: { rgb: "44534B" },
              bold: row === 2,
            },
            alignment: { horizontal: "center", vertical: "center" },
          };
        } else if (row === headerRow) {
          cell.s = {
            fill: { fgColor: { rgb: "0B5B35" } },
            font: {
              name: "Aptos",
              sz: 10,
              bold: true,
              color: { rgb: "FFFFFF" },
            },
            alignment: {
              horizontal: column === 2 ? "left" : "center",
              vertical: "center",
              wrapText: true,
            },
            border,
          };
        } else if (row >= firstDataRow) {
          cell.s = {
            fill: {
              fgColor: { rgb: row % 2 === 0 ? "FFFFFF" : "F8FBF8" },
            },
            font: {
              name: "Aptos",
              sz: 10,
              color: { rgb: "334A3C" },
              bold: column === 4,
            },
            alignment: {
              horizontal:
                column === 2
                  ? "left"
                  : column === 4
                    ? "right"
                    : "center",
              vertical: "center",
              wrapText: column === 2 || column === 4,
            },
            border,
          };
        }
      }
    }

    if (lastDataRow >= firstDataRow) {
      worksheet["!autofilter"] = {
        ref: XLSX.utils.encode_range({
          s: { r: headerRow, c: 0 },
          e: { r: lastDataRow, c: 4 },
        }),
      };
    }

    const workbook = XLSX.utils.book_new();
    workbook.Props = {
      Title: "Total Realisasi per Indikator",
      Subject: `Laporan ${selectedYear} · ${selectedQuarter}`,
      Author: "E-Kinerja UIN Ar-Raniry",
    };
    XLSX.utils.book_append_sheet(workbook, worksheet, "Total Realisasi");
    const yearFileName =
      year === "all" ? "semua-tahun" : year === "unassigned" ? "tanpa-tahun" : year;
    const quarterFileName =
      quarter === "all"
        ? "semua-triwulan"
        : quarter === "unassigned"
          ? "tanpa-triwulan"
          : `triwulan-${quarter}`;
    XLSX.writeFile(
      workbook,
      `total-realisasi-${yearFileName}-${quarterFileName}.xlsx`,
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-40 flex-col gap-1 text-xs font-semibold text-[#334A3C]">
            Tahun
            <select
              value={year}
              onChange={(event) => setYear(event.target.value)}
              className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
            >
              <option value="all">Semua tahun</option>
              {years.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
              <option value="unassigned">Belum ditetapkan</option>
            </select>
          </label>
          <label className="flex min-w-40 flex-col gap-1 text-xs font-semibold text-[#334A3C]">
            Triwulan
            <select
              value={quarter}
              onChange={(event) => setQuarter(event.target.value)}
              className="rounded-lg border border-[#DCE6DF] bg-white px-3 py-2 text-sm font-normal text-[#17231D]"
            >
              <option value="all">Semua triwulan</option>
              <option value="1">Triwulan I</option>
              <option value="2">Triwulan II</option>
              <option value="3">Triwulan III</option>
              <option value="4">Triwulan IV</option>
              <option value="unassigned">Belum ditetapkan</option>
            </select>
          </label>
        </div>
        <button
          type="button"
          onClick={exportToExcel}
          disabled={displayedGroups.length === 0}
          className="rounded-lg bg-[#0B5B35] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#073B25] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cetak Excel
        </button>
      </div>

      {displayedGroups.length === 0 ? (
        <EmptyDashboardState>
          Tidak ada realisasi untuk tahun dan triwulan yang dipilih.
        </EmptyDashboardState>
      ) : (
        <div className="flex flex-col gap-6">
          {displayedGroups.map((group) => (
            <section
              key={`${group.year ?? "unassigned"}-${group.quarter ?? "unassigned"}`}
            >
              <h3 className="mb-3 border-b border-[#E5EEE8] pb-2 text-sm font-bold text-[#334A3C]">
                {group.year ? `Tahun ${group.year} · ` : ""}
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
                          <span className="font-semibold text-[#44534B]">
                            {item.name}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center text-[#44534B]">
                          {item.facultyCount}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-[#173B27]">
                          {formatRealization(item)}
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
