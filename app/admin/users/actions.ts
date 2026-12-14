"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateUserProfile(formData: FormData) {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    throw new Error("Akses hanya untuk Admin Biro.");
  }

  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  const facultyId = String(formData.get("faculty_id") ?? "") || null;

  if (!userId || !["admin_biro", "admin_fakultas"].includes(role)) {
    throw new Error("Data pengguna tidak valid.");
  }
  if (role === "admin_fakultas" && !facultyId) {
    throw new Error("Admin Fakultas harus terhubung ke fakultas atau unit.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role, faculty_id: role === "admin_biro" ? null : facultyId })
    .eq("id", userId);

  if (error) throw new Error(error.message);
  revalidatePath("/admin/users");
  redirect("/admin/users?notice=" + encodeURIComponent("Akses pengguna berhasil diperbarui.") + "&modal=closed");
}

export async function updateUserPassword(formData: FormData) {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    throw new Error("Akses hanya untuk Admin Biro.");
  }

  const userId = String(formData.get("user_id") ?? "");
  const password = String(formData.get("password") ?? "");
  const passwordConfirmation = String(formData.get("password_confirmation") ?? "");

  if (!userId) throw new Error("Pengguna tidak valid.");
  if (password.length < 8) {
    throw new Error("Password minimal harus terdiri dari 8 karakter.");
  }
  if (password !== passwordConfirmation) {
    throw new Error("Konfirmasi password tidak cocok.");
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient.auth.admin.updateUserById(userId, {
    password,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/users");
  redirect("/admin/users?notice=" + encodeURIComponent("Password pengguna berhasil diperbarui."));
}

export async function createFacultyUnit(formData: FormData) {
  const session = await getCurrentProfile();
  if (!session || session.profile.role !== "admin_biro") {
    throw new Error("Akses hanya untuk Admin Biro.");
  }

  const name = String(formData.get("name") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();
  const adminName = String(formData.get("admin_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const passwordConfirmation = String(
    formData.get("password_confirmation") ?? "",
  );
  if (!name || !code || !adminName || !email || !password) {
    throw new Error("Semua data unit dan akun admin wajib diisi.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Format email tidak valid.");
  }
  if (password.length < 8) {
    throw new Error("Password minimal harus terdiri dari 8 karakter.");
  }
  if (password !== passwordConfirmation) {
    throw new Error("Konfirmasi password tidak cocok.");
  }

  const adminClient = createAdminClient();
  const { data: faculties, error: facultyError } = await adminClient
    .from("faculties")
    .select("code");
  if (facultyError) {
    throw new Error(`Gagal memeriksa kode unit: ${facultyError.message}`);
  }
  const normalizedCode = code.toLocaleLowerCase("id-ID");
  if (
    (faculties ?? []).some(
      (faculty) =>
        faculty.code?.trim().toLocaleLowerCase("id-ID") === normalizedCode,
    )
  ) {
    throw new Error("Kode unit sudah digunakan.");
  }

  const { data: faculty, error: createFacultyError } = await adminClient
    .from("faculties")
    .insert({ name, code, status: "Aktif" })
    .select("id")
    .single();
  if (createFacultyError) {
    throw new Error(`Gagal menambahkan unit: ${createFacultyError.message}`);
  }

  const { data: createdUser, error: createUserError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: adminName },
    });
  if (createUserError) {
    const { error: rollbackError } = await adminClient
      .from("faculties")
      .delete()
      .eq("id", faculty.id);
    if (rollbackError) {
      throw new Error(
        `Gagal membuat akun admin: ${createUserError.message}. Unit juga gagal dibatalkan: ${rollbackError.message}`,
      );
    }
    throw new Error(`Gagal membuat akun admin: ${createUserError.message}`);
  }

  const { error: profileError } = await adminClient.from("profiles").upsert(
    {
      id: createdUser.user.id,
      full_name: adminName,
      role: "admin_fakultas",
      faculty_id: faculty.id,
    },
    { onConflict: "id" },
  );
  if (profileError) {
    const { error: deleteUserError } = await adminClient.auth.admin.deleteUser(
      createdUser.user.id,
    );
    const { error: deleteFacultyError } = await adminClient
      .from("faculties")
      .delete()
      .eq("id", faculty.id);
    if (deleteUserError || deleteFacultyError) {
      throw new Error(
        `Gagal membuat profil admin: ${profileError.message}. Pembersihan akun/unit gagal: ${deleteUserError?.message ?? deleteFacultyError?.message}`,
      );
    }
    throw new Error(`Gagal membuat profil admin: ${profileError.message}`);
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/indikator");
  redirect(
    "/admin/users?notice=" +
      encodeURIComponent("Unit berhasil ditambahkan.") +
      "&modal=closed",
  );
}
