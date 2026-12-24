import { validateRenewalBackend } from "../renewal/backend-policy.mjs";
import { createBrowserClient } from "@supabase/ssr";

export type UserRole = "admin" | "sub_admin" | "teacher" | "assistant" | "manager" | "student" | "guardian";

export type Profile = {
  id: string;
  role: UserRole;
  display_name: string;
  must_change_password?: boolean;
};

export type StudentRow = {
  phone?: string | null;
  guardianPhones?: string[];
  id: string;
  name: string;
  school: string | null;
  grade: string | null;
  status: string;
  attendanceRate?: number | null;
  attendanceChecked?: number;
  enrollments: {
    class_id: string;
    status: "active" | "paused" | "completed";
    classes: { name: string; subject: string } | null;
  }[];
};

export type AcademyClass = {
  id: string;
  name: string;
  subject: string;
  subject_id?: string | null;
  room: string | null;
  color: string;
  active: boolean;
};

export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!validateRenewalBackend({ url, key: anonKey, approvedProject: process.env.NEXT_PUBLIC_RENEWAL_PROJECT_REF }).ok) return null;
  if (!url || !anonKey) return null;
  return createBrowserClient(url, anonKey);
}
