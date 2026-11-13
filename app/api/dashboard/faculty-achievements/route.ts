import { NextResponse } from "next/server";
import type { DashboardFacultyAchievement } from "@/components/DashboardAchievementPanel";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const session = await getCurrentProfile();
  if (!session) {
    return NextResponse.json({ error: "Sesi login tidak ditemukan." }, { status: 401 });
  }
  if (!["admin_biro", "admin_fakultas"].includes(session.profile.role)) {
    return NextResponse.json({ error: "Akses tidak diizinkan." }, { status: 403 });
  }

  const params = new URL(request.url).searchParams;
  const year = params.get("year") ?? "";
  const quarter = params.get("quarter") ?? "";
  if ((year && !/^\d{4}$/.test(year)) || (quarter && !/^[1-4]$/.test(quarter))) {
    return NextResponse.json({ error: "Filter tahun atau triwulan tidak valid." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc(
    "get_faculty_achievement_summary_filtered",
    {
      p_year: year || null,
      p_quarter: quarter || null,
    },
  );
  if (error) {
    return NextResponse.json(
      { error: `Gagal memuat ringkasan capaian: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({
    achievements: ((data ?? []) as DashboardFacultyAchievement[]).map((achievement) => ({
      ...achievement,
      assignment_count: Number(achievement.assignment_count),
      average_capaian: Number(achievement.average_capaian),
    })),
  });
}
