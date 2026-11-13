import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/server";

const expectedIndicatorCount = 147;

type Faculty = {
  id: string;
  name: string;
  code: string;
  status: string;
};

type SourceIndicator = {
  programCode: string;
  name: string;
  unit: string | null;
  target: number | null;
  organization: string;
};

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function normalizeProgramCode(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/g, "").trim() : "";
}

function codeKey(code: string) {
  return code.trim().toUpperCase();
}

async function removeImportedIndicators(
  supabase: SupabaseClient,
  indicators: Array<{ id: string }>,
) {
  if (indicators.length === 0) return null;
  const { error } = await supabase
    .from("indicators")
    .delete()
    .in(
      "id",
      indicators.map((indicator) => indicator.id),
    );
  return error;
}

export async function importTw4Workbook(
  file: File,
  supabase: SupabaseClient,
) {
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Pilih file Excel .xlsx yang benar.");
  }
  if (file.size > 1_000_000) {
    throw new Error("Ukuran file melebihi batas 1 MB.");
  }

  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheet = workbook.Sheets["lamp 1 rev (2)"];
  if (!sheet) {
    throw new Error('Sheet "lamp 1 rev (2)" tidak ditemukan.');
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
  });
  const sourceIndicators: SourceIndicator[] = [];

  for (const row of rows.slice(5)) {
    const programCode = normalizeProgramCode(row[0]);
    const name = normalizeText(row[1]);
    const unit = normalizeText(row[2]) || null;
    const target =
      typeof row[5] === "number" && Number.isFinite(row[5]) ? row[5] : null;
    const organization = normalizeText(row[9]);

    if (programCode && name && organization) {
      sourceIndicators.push({
        programCode,
        name,
        unit,
        target,
        organization,
      });
    }
  }

  if (sourceIndicators.length !== expectedIndicatorCount) {
    throw new Error(
      `Jumlah baris indikator tidak sesuai: ditemukan ${sourceIndicators.length}, seharusnya ${expectedIndicatorCount}.`,
    );
  }

  const { data: faculties, error: facultyError } = await supabase
    .from("faculties")
    .select("id, name, code, status");
  if (facultyError) throw new Error(facultyError.message);

  const knownFaculties = (faculties ?? []) as Faculty[];
  const activeFaculties = knownFaculties.filter(
    (faculty) => faculty.status === "Aktif",
  );

  function findActiveFaculty(code: string) {
    const matches = activeFaculties.filter(
      (faculty) => codeKey(faculty.code) === codeKey(code),
    );
    if (matches.length !== 1) {
      throw new Error(
        `Unit aktif dengan kode "${code}" tidak ditemukan atau tidak unik.`,
      );
    }
    return matches[0];
  }

  const aakk = findActiveFaculty("BIRO AAKK");
  const lpm = findActiveFaculty("LPM");
  const lp2m = findActiveFaculty("LP2M");

  const newUnitSpecs = [
    { name: "Biro AUPK", code: "BIRO AUPK" },
    { name: "LPM/CDC", code: "LPM/CDC" },
    { name: "SPI", code: "SPI" },
    { name: "PLI", code: "PLI" },
  ];
  for (const unit of newUnitSpecs) {
    const matches = knownFaculties.filter(
      (faculty) => codeKey(faculty.code) === codeKey(unit.code),
    );
    if (matches.length > 1) {
      throw new Error(`Kode unit "${unit.code}" sudah digunakan lebih dari satu kali.`);
    }
    if (matches[0] && matches[0].status !== "Aktif") {
      throw new Error(
        `Unit "${unit.name}" sudah ada tetapi tidak aktif. Aktifkan unit tersebut terlebih dahulu.`,
      );
    }
  }

  const excludedFacultyCodes = new Set([
    "LPM",
    "LP2M",
    "BIRO AAKK",
    ...newUnitSpecs.map((unit) => codeKey(unit.code)),
  ]);
  const allFacultyRecipients = activeFaculties.filter(
    (faculty) => !excludedFacultyCodes.has(codeKey(faculty.code)),
  );
  if (allFacultyRecipients.length === 0) {
    throw new Error("Tidak ada fakultas aktif untuk indikator berlabel fakultas.");
  }

  const allowedOrganizations = new Set([
    "LPM",
    "LP2M",
    "AAKK",
    "FAKULTAS AAKK",
    "AUPK",
    "LPM/CDC",
    "SPI",
    "PLI",
    "FAKULTAS",
  ]);
  const unknownOrganization = sourceIndicators.find(
    (indicator) => !allowedOrganizations.has(indicator.organization.toUpperCase()),
  );
  if (unknownOrganization) {
    throw new Error(
      `Label unit kerja "${unknownOrganization.organization}" tidak dikenali.`,
    );
  }

  const indicatorNames = [...new Set(sourceIndicators.map(({ name }) => name))];
  const { data: existingQuarterFour, error: existingError } = await supabase
    .from("indicators")
    .select("name")
    .eq("quarter", "4")
    .in("name", indicatorNames);
  if (existingError) throw new Error(existingError.message);
  if (existingQuarterFour?.length) {
    throw new Error(
      `${existingQuarterFour.length} indikator dengan nama yang sama sudah ada di Triwulan IV. Tidak ada indikator yang diimpor.`,
    );
  }

  const existingCodes = new Set<string>();
  let offset = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from("indicators")
      .select("code")
      .order("created_at", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    for (const indicator of data ?? []) {
      if (indicator.code) existingCodes.add(indicator.code);
    }
    if ((data?.length ?? 0) < pageSize) break;
    offset += pageSize;
  }

  let nextCodeNumber = [...existingCodes].reduce((highest, code) => {
    const match = /^IND-(\d+)$/i.exec(code);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const indicatorsToInsert = sourceIndicators.map((indicator) => {
    let code: string;
    do {
      nextCodeNumber += 1;
      code = `IND-${String(nextCodeNumber).padStart(3, "0")}`;
    } while (existingCodes.has(code));
    existingCodes.add(code);

    return {
      code,
      name: indicator.name,
      description: `Kode Program Excel: ${indicator.programCode}`,
      category: "Pendidikan",
      target: indicator.target,
      unit: indicator.unit,
      period: "Tahunan 2026",
      quarter: "4",
      deadline: "2026-12-31",
    };
  });

  const importFaculties = [...knownFaculties];
  const newUnits = newUnitSpecs.filter(
    (unit) =>
      !knownFaculties.some(
        (faculty) => codeKey(faculty.code) === codeKey(unit.code),
      ),
  );
  if (newUnits.length > 0) {
    const { data, error } = await supabase
      .from("faculties")
      .insert(
        newUnits.map((unit) => ({
          name: unit.name,
          code: unit.code,
          status: "Aktif",
        })),
      )
      .select("id, name, code, status");
    if (error) throw new Error(`Gagal menambahkan unit: ${error.message}`);
    importFaculties.push(...((data ?? []) as Faculty[]));
  }

  function findImportUnit(code: string) {
    const matches = importFaculties.filter(
      (faculty) =>
        faculty.status === "Aktif" && codeKey(faculty.code) === codeKey(code),
    );
    if (matches.length !== 1) {
      throw new Error(
        `Unit aktif dengan kode "${code}" tidak ditemukan atau tidak unik.`,
      );
    }
    return matches[0];
  }

  const aupk = findImportUnit("BIRO AUPK");
  const lpmCdc = findImportUnit("LPM/CDC");
  const spi = findImportUnit("SPI");
  const pli = findImportUnit("PLI");

  function getRecipients(organization: string) {
    switch (organization.toUpperCase()) {
      case "LPM":
        return [lpm];
      case "LP2M":
        return [lp2m];
      case "AAKK":
      case "FAKULTAS AAKK":
        return [aakk];
      case "AUPK":
        return [aupk];
      case "LPM/CDC":
        return [lpmCdc];
      case "SPI":
        return [spi];
      case "PLI":
        return [pli];
      case "FAKULTAS":
        return allFacultyRecipients;
      default:
        throw new Error(`Label unit kerja "${organization}" tidak dikenali.`);
    }
  }

  const recipientsByIndicator = sourceIndicators.map(({ organization }) =>
    getRecipients(organization),
  );
  const { data: createdIndicators, error: indicatorError } = await supabase
    .from("indicators")
    .insert(indicatorsToInsert)
    .select("id, code");
  if (indicatorError) {
    throw new Error(`Gagal menyimpan indikator: ${indicatorError.message}`);
  }

  const insertedIndicators = createdIndicators ?? [];
  if (insertedIndicators.length !== indicatorsToInsert.length) {
    const cleanupError = await removeImportedIndicators(
      supabase,
      insertedIndicators,
    );
    const cleanupNotice = cleanupError
      ? ` Pembersihan indikator juga gagal: ${cleanupError.message}.`
      : "";
    throw new Error(
      `Jumlah indikator tersimpan tidak sesuai. Impor dibatalkan.${cleanupNotice}`,
    );
  }

  const indicatorIds = new Map(
    insertedIndicators.map((indicator) => [indicator.code, indicator.id]),
  );
  const assignments = indicatorsToInsert.flatMap((indicator, index) => {
    const indicatorId = indicatorIds.get(indicator.code);
    if (!indicatorId) return [];
    return recipientsByIndicator[index].map((faculty) => ({
      indicator_id: indicatorId,
      faculty_id: faculty.id,
    }));
  });

  if (assignments.length === 0) {
    const cleanupError = await removeImportedIndicators(
      supabase,
      insertedIndicators,
    );
    const cleanupNotice = cleanupError
      ? ` Pembersihan indikator juga gagal: ${cleanupError.message}.`
      : "";
    throw new Error(`Tidak ada penugasan unit yang valid.${cleanupNotice}`);
  }

  const { error: assignmentError } = await supabase
    .from("indicator_assignments")
    .insert(assignments);
  if (assignmentError) {
    const cleanupError = await removeImportedIndicators(
      supabase,
      insertedIndicators,
    );
    const cleanupNotice = cleanupError
      ? ` Pembersihan indikator juga gagal: ${cleanupError.message}.`
      : " Indikator yang baru dibuat sudah dibatalkan.";
    throw new Error(
      `Gagal menyimpan penugasan unit: ${assignmentError.message}.${cleanupNotice}`,
    );
  }

  return {
    indicators: indicatorsToInsert.length,
    assignments: assignments.length,
    numericTargets: sourceIndicators.filter(
      (indicator) => indicator.target !== null,
    ).length,
    unitsCreated: newUnits.length,
  };
}
