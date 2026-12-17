"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { notifyFacultyAdmin } from "@/lib/notifications";
import { getCurrentProfile } from "@/lib/auth";

export async function verifyAssignment(
  id: string,
  action: "approve" | "reject",
  note?: string,
) {
  const supabase = await createClient();
  const { data: assignment, error: assignmentError } = await supabase
    .from("indicator_assignments")
    .select("faculty_id, indicators(code)")
    .eq("id", id)
    .single();
  if (assignmentError) throw new Error(assignmentError.message);
  if (!assignment) throw new Error("Data indikator tidak ditemukan.");

  const { error } = await supabase
    .from("indicator_assignments")
    .update({
      status: action === "approve" ? "Diverifikasi" : "Ditolak",
      note: action === "reject" ? note : null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);
  const indicator = Array.isArray(assignment?.indicators)
    ? assignment.indicators[0]
    : assignment?.indicators;
  const notificationText =
    `Indikator ${indicator?.code ?? ""} telah ${action === "approve" ? "Diverifikasi" : "Ditolak"}` +
    (action === "reject" ? ` [[indicator-assignment:${id}]]` : "");
  await notifyFacultyAdmin(assignment.faculty_id, notificationText);

  revalidatePath("/admin/monitoring");
  revalidatePath(`/admin/monitoring/${id}`);
  redirect(`/admin/monitoring/${id}?notice=` + encodeURIComponent(action === "approve" ? "Indikator berhasil diverifikasi." : "Submit indikator berhasil ditolak."));
}

export async function cancelVerification(id: string) {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    throw new Error("Akses hanya untuk Admin Biro.");
  }

  const supabase = await createClient();
  const { data: assignment, error: assignmentError } = await supabase
    .from("indicator_assignments")
    .select("faculty_id, status, indicators(code)")
    .eq("id", id)
    .single();
  if (assignmentError) throw new Error(assignmentError.message);
  if (!assignment) throw new Error("Data indikator tidak ditemukan.");
  if (assignment.status !== "Diverifikasi") {
    throw new Error("Hanya verifikasi yang sudah selesai yang dapat dibatalkan.");
  }

  const { data: updatedAssignment, error } = await supabase
    .from("indicator_assignments")
    .update({ status: "Draft", note: null })
    .eq("id", id)
    .eq("status", "Diverifikasi")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!updatedAssignment) {
    throw new Error("Status indikator berubah. Muat ulang halaman lalu coba lagi.");
  }

  const indicator = Array.isArray(assignment.indicators)
    ? assignment.indicators[0]
    : assignment.indicators;
  await notifyFacultyAdmin(
    assignment.faculty_id,
    `Verifikasi indikator ${indicator?.code ?? ""} dibatalkan. Status dikembalikan ke Draft dan perlu diajukan ulang. [[indicator-assignment:${id}]]`,
  );

  revalidatePath("/admin/monitoring");
  revalidatePath(`/admin/monitoring/${id}`);
  redirect(
    `/admin/monitoring/${id}?notice=` +
      encodeURIComponent("Verifikasi dibatalkan. Status indikator kembali menjadi Draft."),
  );
}
