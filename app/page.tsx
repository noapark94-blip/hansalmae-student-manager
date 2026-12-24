"use client";
import { ContactExportButton } from "./contact-export";
import { StudentRosterPrintButton } from "./student-roster-print";
import rosterPrintStyles from "./student-roster-print.module.css";
import { InitialPageGate } from "./initial-page-gate";
import { FamilyLoading } from "./family-loading";

import { clearFamilyPageCache } from "./family-page-cache";
import { RecordWorkProvider, RecordWorkPanel } from "./record-work";
import { ScheduleReminderProvider } from "./schedule-reminders";

import dynamic from "next/dynamic";
import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseBrowserClient, type AcademyClass, type Profile, type StudentRow, type UserRole } from "./supabase";
const TeacherScheduleHub=dynamic(()=>import("./teacher-schedule-hub").then(module=>module.TeacherScheduleHub),{loading:()=> <FamilyLoading/>});
const AttendanceBoard=dynamic(()=>import("./attendance-board").then(module=>module.AttendanceBoard),{loading:()=> <FamilyLoading/>});
const MakeupBoard=dynamic(()=>import("./makeup-board").then(module=>module.MakeupBoard),{loading:()=> <FamilyLoading/>});
const AssignmentBoard=dynamic(()=>import("./assignment-board").then(module=>module.AssignmentBoard),{loading:()=> <FamilyLoading/>});
const ConsultationBoard=dynamic(()=>import("./consultation-board").then(module=>module.ConsultationBoard),{loading:()=> <FamilyLoading/>});
const CommunicationBoard=dynamic(()=>import("./communication-board").then(module=>module.CommunicationBoard),{loading:()=> <FamilyLoading/>});
const SettingsBoard=dynamic(()=>import("./settings-board").then(module=>module.SettingsBoard),{loading:()=> <FamilyLoading/>});
import { AccountDeletionPanel } from "./account-deletion-panel";
import { MyAccount } from "./my-account";
const StudentDetailHub=dynamic(()=>import("./student-detail-hub").then(module=>module.StudentDetailHub),{loading:()=> <FamilyLoading/>});
const FamilyCalendarView=dynamic(()=>import("./family-dashboard").then(module=>module.FamilyCalendarView),{loading:()=> <FamilyLoading/>});
const FamilyLiveDashboard=dynamic(()=>import("./family-dashboard").then(module=>module.FamilyLiveDashboard),{loading:()=> <FamilyLoading/>});
const FamilyScheduleView=dynamic(()=>import("./family-dashboard").then(module=>module.FamilyScheduleView),{loading:()=> <FamilyLoading/>});
const FamilySummaryReportView=dynamic(()=>import("./family-dashboard").then(module=>module.FamilySummaryReportView),{loading:()=> <FamilyLoading/>});
const FamilyGradesView=dynamic(()=>import("./family-grades-view").then(module=>module.FamilyGradesView),{loading:()=> <FamilyLoading/>});
import { StudentLifecycleDashboard, type StudentStatusFilter } from "./student-lifecycle-dashboard";
import { NotificationCenter, type StaffLessonTarget } from "./notification-center";
const ExpenseBoard=dynamic(()=>import("./expense-board").then(module=>module.ExpenseBoard),{loading:()=> <FamilyLoading/>});
const ExamLibrary=dynamic(()=>import("./exam-library").then(module=>module.ExamLibrary),{loading:()=> <FamilyLoading/>});
const TuitionBoard=dynamic(()=>import("./tuition-board").then(module=>module.TuitionBoard),{loading:()=> <FamilyLoading/>});
const OperationsAnalytics=dynamic(()=>import("./operations-analytics").then(module=>module.OperationsAnalytics),{loading:()=> <FamilyLoading/>});
const BackupBoard=dynamic(()=>import("./backup-board").then(module=>module.BackupBoard),{loading:()=> <FamilyLoading/>});
const BulkImportBoard=dynamic(()=>import("./bulk-import-board").then(module=>module.BulkImportBoard),{loading:()=> <FamilyLoading/>});
const BulkAccountBoard=dynamic(()=>import("./bulk-account-board").then(module=>module.BulkAccountBoard),{loading:()=> <FamilyLoading/>});
import { SidebarNavigation } from "./sidebar-navigation";
import { reorderById, useSortableOrder } from "./use-sortable-order";
const BulkRegistrationGuide=dynamic(()=>import("./bulk-registration-guide").then(module=>module.BulkRegistrationGuide),{loading:()=> <FamilyLoading/>});
import { MobileConsultationSearch } from "./mobile-consultation-search";
import { ConsultationClassSearch } from "./consultation-class-search";
const TeacherClassWorkspace=dynamic(()=>import("./teacher-class-workspace").then(module=>module.TeacherClassWorkspace),{loading:()=> <FamilyLoading/>});
import type { WeeklyTimetableRow } from "./weekly-timetable";
const AlimtalkSendCenter=dynamic(()=>import("./alimtalk-send-center").then(module=>module.AlimtalkSendCenter),{loading:()=> <FamilyLoading/>});
import { HansalmaeIcon, viewIcon } from "./hansalmae-icons";
import { useMobileGreeting } from "./mobile-greeting";
import { AccountRecovery, ForcedPasswordChange } from "./account-recovery";
import { AppInstallPrompt, KakaoInstallButtonRecovery } from "./app-install-prompt";
import { GuardianPushPrompt, PushDeviceAccountSync } from "./guardian-push-toggle";
const GradeProgressionBoard=dynamic(()=>import("./grade-progression-board").then(module=>module.GradeProgressionBoard),{loading:()=> <FamilyLoading/>});
const VocabularyTestGenerator=dynamic(()=>import("./vocabulary-test-generator").then(module=>module.VocabularyTestGenerator),{loading:()=> <FamilyLoading/>});
import confirmStyles from "./message-confirm.module.css";

const TimetablePlanner=dynamic(()=>import("./planner/planner").then(m=>m.TimetablePlanner),{loading:()=> <FamilyLoading/>});

export type View = "timetable-planner" | "dashboard" | "students" | "bulk-import" | "bulk-accounts" | "guide" | "class-management" | "schedule" | "corrections" | "transport" | "attendance" | "makeups" | "assignments" | "vocabulary-tests" | "exam-library" | "alimtalk" | "reports" | "calendar" | "grades" | "consultations" | "communications" | "tuition" | "expenses" | "analytics" | "backup" | "settings" | "my-account" | "audit";

const VIEW_STORAGE_KEY = "hansalmae:last-view";
const SIDEBAR_COLLAPSED_STORAGE_KEY = "hansalmae:sidebar-collapsed";
const VIEW_VALUES: readonly View[] = ["timetable-planner","dashboard", "students", "bulk-import", "bulk-accounts", "guide", "class-management", "schedule", "corrections", "transport", "attendance", "makeups", "assignments", "vocabulary-tests", "exam-library", "alimtalk", "reports", "calendar", "grades", "consultations", "communications", "tuition", "expenses", "analytics", "backup", "settings", "my-account", "audit"];
const isView = (value: string): value is View => VIEW_VALUES.includes(value as View);
type StudentFormValues = {
  name: string;
  school: string;
  grade: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  residence: string;
  pickupLocation: string;
  dropoffLocation: string;
  status: string;
  internalNote: string;
  classIds: string[];
};
type StudentDetails = {
  id: string;
  name: string;
  school: string;
  grade: string;
  phone: string;
  residence: string;
  pickupLocation: string;
  dropoffLocation: string;
  status: string;
  internalNote: string;
  guardianName?: string;
  guardianPhone?: string;
};
type ClassFormValues = {
  name: string;
  subject: string;
  subjectId: string;
  room: string;
  color: string;
};
type SubjectOption = {
  id: string;
  name: string;
  main_subject: string;
  parent_id: string | null;
};
type MainSubjectFilter = "전체" | "국어" | "영어" | "수학";
type SchoolOption = { id: string; name: string };
type LiveTodayClass = {
  id: string;
  time: string;
  name: string;
  room: string | null;
  color: string;
  teachers: string;
  enrolled: number;
  present: number;
};
type LiveAttendance = {
  present: number;
  late: number;
  absent: number;
  checked: number;
};
type LiveDashboard = {
  todayClasses: LiveTodayClass[];
  attendance: LiveAttendance & { makeup: number };
  weekAttendance: (LiveAttendance & { weekday: number })[];
};
type MobileMakeupItem = {
  recordKind?: "absence" | "schedule";
  status?: "scheduled" | "completed" | "cancelled" | null;
};
type MobileVehicleRow = {
  studentId: string;
  weekday: number;
  pickupTime: string | null;
  dropoffTime: string | null;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  pickupExcluded: boolean;
  dropoffExcluded: boolean;
};
type MobileManualVehicleRow = { studentId: string; weekday: number; direction: "pickup" | "dropoff"; time: string };
type MobileVehicleSummary = { pickup: number; dropoff: number; excluded: number; missingLocations: number; hasNote: boolean; nextTime: string | null };
type MobileAdminSummary = { accountRequests: number; unpaidStudents: number; overdueConsultations: number; gradeTransitions: number };
type AssistantCorrectionSummary = { total: number; korean: number; english: number; math: number };
type AssignmentCount = {
  unsubmitted: number;
  reviewPending: number;
  total: number;
};
type ConsultationCount = { overdue: number; upcoming: number };
type PauseReturnAlerts = {
  overdue: number;
  upcoming: number;
  students: {
    id: string;
    name: string;
    expectedOn: string;
    overdue: boolean;
  }[];
};

function formatPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

const SIGNUP_EMAIL_PATTERN = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;
const COMMON_EMAIL_DOMAINS = [
  ["네이버", "naver.com"],
  ["Gmail", "gmail.com"],
  ["다음", "daum.net"],
  ["한메일", "hanmail.net"],
  ["카카오", "kakao.com"],
  ["iCloud", "icloud.com"],
] as const;

const nav: { id: View; label: string; icon: string }[] = [
  { id: "dashboard", label: "홈", icon: "⌂" },
  { id: "students", label: "학생", icon: "人" },
  { id: "bulk-import", label: "학생 일괄 등록", icon: "＋" },
  { id: "bulk-accounts", label: "계정 일괄 생성", icon: "♙" },
  { id: "guide", label: "일괄 등록 설명서", icon: "?" },
  { id: "class-management", label: "클래스 관리", icon: "▤" },
  { id: "timetable-planner", label: "시간표 편성", icon: "▦" },
  { id: "schedule", label: "전과목 시간표", icon: "▦" },
  { id: "corrections", label: "첨삭 시간표", icon: "✎" },
  { id: "transport", label: "차량 운행표", icon: "◇" },
  { id: "attendance", label: "출결 입력", icon: "✓" },
  { id: "makeups", label: "결석·보강", icon: "↻" },
  { id: "assignments", label: "과제·첨삭", icon: "✎" },
  { id: "vocabulary-tests", label: "단어 시험 출제", icon: "☷" },
  { id: "exam-library", label: "기출자료실", icon: "▤" },
  { id: "alimtalk", label: "알림톡 발송", icon: "♧" },
  { id: "consultations", label: "상담", icon: "☏" },
  { id: "communications", label: "공지·문자", icon: "▣" },
  { id: "tuition", label: "원비 정산", icon: "₩" },
  { id: "expenses", label: "지출 관리", icon: "₩" },
  { id: "analytics", label: "운영 현황", icon: "▥" },
  { id: "backup", label: "데이터 백업", icon: "⇩" },
  { id: "settings", label: "계정·역할", icon: "⚙" },
  { id: "my-account", label: "내 계정", icon: "♙" },
];

const roleLabels: Record<string, string> = {
  admin: "관리자",
  sub_admin: "부관리자",
  teacher: "교사",
  assistant: "조교",
  manager: "실장님",
  student: "학생",
  guardian: "학부모",
};

function accountDisplayName(profile: Pick<Profile, "display_name" | "role">) {
  return profile.role === "teacher" ? `${profile.display_name} 선생님` : profile.display_name;
}

const roleViews: Record<UserRole, View[]> = {
  admin: ["exam-library", "timetable-planner", "dashboard", "students", "bulk-import", "bulk-accounts", "guide", "class-management", "schedule", "corrections", "transport", "attendance", "makeups", "assignments", "vocabulary-tests", "alimtalk", "consultations", "communications", "tuition", "expenses", "analytics", "backup", "settings", "my-account", "audit"],
  sub_admin: ["exam-library", "timetable-planner", "dashboard", "students", "guide", "class-management", "schedule", "corrections", "transport", "attendance", "makeups", "assignments", "vocabulary-tests", "alimtalk", "consultations", "communications", "my-account"],
  teacher: ["exam-library", "dashboard", "students", "guide", "class-management", "schedule", "corrections", "transport", "attendance", "makeups", "assignments", "vocabulary-tests", "consultations", "my-account"],
  assistant: ["dashboard", "corrections", "assignments", "vocabulary-tests", "my-account"],
  manager: ["dashboard", "students", "guide", "class-management", "schedule", "corrections", "transport", "attendance", "makeups", "assignments", "vocabulary-tests", "consultations", "my-account"],
  student: ["dashboard", "schedule", "calendar", "grades", "reports", "communications", "my-account"],
  guardian: ["dashboard", "schedule", "calendar", "grades", "reports", "consultations", "communications", "my-account"],
};
const defaultViewForRole = (_role: UserRole): View => "dashboard";

const notices = [
  {
    label: "상담",
    text: "마지막 상담 후 30일이 지난 학생",
    count: 7,
    tone: "wine",
  },
  {
    label: "과제",
    text: "오늘까지 제출하지 않은 과제",
    count: 12,
    tone: "amber",
  },
  { label: "보강", text: "이번 주 예정된 보강 수업", count: 5, tone: "blue" },
];

export default function Home() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [authReady, setAuthReady] = useState(!supabase);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState("");
  const profileLoadSequence = useRef(0);
  const loadedUserIdRef = useRef<string | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [viewRestored, setViewRestored] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [adminHomeMode, setAdminHomeMode] = useState<"operations" | "classes">("operations");
  const [staffLessonTarget,setStaffLessonTarget]=useState<StaffLessonTarget|null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => typeof window !== "undefined" && window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true");
  const [staffMoreOpen, setStaffMoreOpen] = useState(false);
  const [familyMoreOpen, setFamilyMoreOpen] = useState(false);
  const [familyStudentId, setFamilyStudentId] = useState<string | null>(null);
  const [familyStudentReady, setFamilyStudentReady] = useState(false);
  const [toast, setToast] = useState("");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [studentTimetables, setStudentTimetables] = useState<Record<string, WeeklyTimetableRow[]>>({});
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [academyClasses, setAcademyClasses] = useState<AcademyClass[]>([]);
  const [academySubjects, setAcademySubjects] = useState<SubjectOption[]>([]);
  const [academySchools, setAcademySchools] = useState<SchoolOption[]>([]);
  const [classRegistrationOpen, setClassRegistrationOpen] = useState(false);
  const [enrollmentStudent, setEnrollmentStudent] = useState<StudentRow | null>(null);
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null);
  const [studentStatusFilter, setStudentStatusFilter] = useState<StudentStatusFilter>("all");
  const [familyDesktopUrl, setFamilyDesktopUrl] = useState<string | null>(null);

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
      return next;
    });
  };

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 761px)");
    const currentUrl = new URL(window.location.href);
    const isEmbeddedFamilyView = currentUrl.searchParams.has("family-mobile-view");
    const syncFamilyViewport = () => {
      if (isEmbeddedFamilyView || !desktop.matches) {
        setFamilyDesktopUrl(null);
        return;
      }
      currentUrl.searchParams.set("family-mobile-view", "1");
      setFamilyDesktopUrl(currentUrl.toString());
    };
    syncFamilyViewport();
    desktop.addEventListener("change", syncFamilyViewport);
    return () => desktop.removeEventListener("change", syncFamilyViewport);
  }, []);

  useEffect(() => {
    const savedView = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (savedView && isView(savedView)) setView(savedView);
    setViewRestored(true);
  }, []);

  useEffect(() => {
    if (viewRestored) window.localStorage.setItem(VIEW_STORAGE_KEY, view);
  }, [view, viewRestored]);

  useEffect(() => {
    if (profile && !roleViews[profile.role].includes(view)) setView(defaultViewForRole(profile.role));
  }, [profile, view]);

  useEffect(() => {
    if (!profile || (profile.role !== "guardian" && profile.role !== "student")) return;
    const url = new URL(window.location.href);
    const studentId = url.searchParams.get("feedStudent") ?? undefined;
    const lessonId = url.searchParams.get("feedLesson") ?? undefined;
    const correctionId = url.searchParams.get("feedCorrection") ?? undefined;
    if (!studentId || (!lessonId && !correctionId)) return;
    const target = { studentId, lessonId, correctionId };
    window.sessionStorage.setItem("hansalmae:family-report-target", JSON.stringify(target));
    setView("dashboard");
    for (const key of ["feedStudent", "feedLesson", "feedCorrection"]) url.searchParams.delete(key);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    window.setTimeout(() => window.dispatchEvent(new CustomEvent("hansalmae:open-family-report", { detail: target })), 100);
  }, [profile]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const loadProfile = async (nextUser: User | null) => {
      const loadSequence = ++profileLoadSequence.current;
      loadedUserIdRef.current = nextUser?.id ?? null;
      setFamilyMoreOpen(false);
      setStaffMoreOpen(false);
      setAuthReady(false);
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setAuthError("");
        setAuthReady(true);
        return;
      }

      let role: string | null = null;
      let roleError = false;
      let profileError = false;
      let ownProfile: { display_name: string; must_change_password: boolean; role: string; is_active: boolean } | null = null;
      const retryDelays = [0, 250, 650];

      for (const retryDelay of retryDelays) {
        if (retryDelay) await new Promise((resolve) => window.setTimeout(resolve, retryDelay));
        if (loadSequence !== profileLoadSequence.current) return;
        const [roleResult, profileResult] = await Promise.all([supabase.rpc("current_user_role"), supabase.from("profiles").select("display_name,must_change_password,role,is_active").eq("id", nextUser.id).maybeSingle()]);
        role = typeof roleResult.data === "string" ? roleResult.data : null;
        roleError = Boolean(roleResult.error);
        profileError = Boolean(profileResult.error);
        if (profileResult.data) ownProfile = profileResult.data;
        if (!roleError && !profileError && role && roleViews[role as UserRole] && ownProfile) break;
      }

      if (loadSequence !== profileLoadSequence.current) return;

      if (roleError || profileError || !ownProfile || !role || !roleViews[role as UserRole]) {
        setAuthError(ownProfile?.role === "guardian" && !ownProfile.is_active ? "자녀 연결 승인 대기 중입니다. 관리자가 확인한 뒤 로그인할 수 있습니다." : "계정 역할을 확인할 수 없습니다. 관리자에게 문의해 주세요.");
        setProfile(null);
      } else {
        if (["assistant","student","guardian"].includes(role) || ((role === "admin" || role === "sub_admin" || role === "teacher" || role === "manager") && window.matchMedia("(max-width: 760px)").matches)) setView("dashboard");
        setAuthError("");
        setProfile({
          id: nextUser.id,
          role: role as UserRole,
          display_name: ownProfile.display_name,
          must_change_password: ownProfile.must_change_password,
        });
      }
      setAuthReady(true);
    };

    void supabase.auth.getUser().then(({ data }) => loadProfile(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;

      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      if (event === "SIGNED_IN" && nextUser?.id === loadedUserIdRef.current) return;

      clearFamilyPageCache(supabase);
      window.setTimeout(() => void loadProfile(nextUser), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !profile || !["admin","sub_admin","teacher","manager"].includes(profile.role)) {
      return;
    }

    let active = true;
    const loadStudents = async () => {
      setStudentsLoading(true);
      setStudentsError("");
      const [{ data, error }, { data: classData, error: classError }, { data: subjectData, error: subjectError }, { data: timetableData, error: timetableError }, { data: attendanceData, error: attendanceError }] = await Promise.all([supabase.rpc("staff_student_roster_with_contacts"), supabase.from("classes").select("id, name, subject, subject_id, room, color, active").eq("active", true).order("name"), supabase.from("academy_subjects").select("id,name,main_subject,parent_id").eq("active", true).order("main_subject").order("name"), supabase.rpc("staff_student_weekly_timetables"), supabase.rpc("staff_student_attendance_rates", { p_days: 30 })]);

      if (!active) return;
      if (error || classError || subjectError || timetableError || attendanceError) {
        setStudentsError("학생 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
        setStudents([]);
      } else {
        const attendanceByStudent = new Map(
          (
            (attendanceData ?? []) as {
              student_id: string;
              checked_count: number;
              attendance_rate: number | null;
            }[]
          ).map((row) => [row.student_id, row]),
        );
        setStudents(
          ((data ?? []) as StudentRow[])
            .map((student) => {
              const attendance = attendanceByStudent.get(student.id);
              return {
                ...student,
                attendanceRate: attendance?.attendance_rate ?? null,
                attendanceChecked: Number(attendance?.checked_count ?? 0),
              };
            })
            .sort((a, b) => a.name.localeCompare(b.name, "ko")),
        );
        setAcademyClasses((classData ?? []) as AcademyClass[]);
        setAcademySubjects((subjectData ?? []) as SubjectOption[]);
        const grouped: Record<string, WeeklyTimetableRow[]> = {};
        for (const entry of (timetableData ?? []) as {
          studentId: string;
          rows: WeeklyTimetableRow[];
        }[])
          grouped[entry.studentId] = entry.rows ?? [];
        setStudentTimetables(grouped);
      }
      setStudentsLoading(false);
    };

    void loadStudents();
    return () => {
      active = false;
    };
  }, [profile, supabase]);

  const allowedNav = useMemo(() => (profile ? nav.filter((item) => roleViews[profile.role].includes(item.id)) : []), [profile]);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((student) => {
      const matchesStatus = studentStatusFilter === "all" || normalizeStudentStatus(student.status) === studentStatusFilter;
      const matchesQuery = studentMatchesContactSearch(student,q);
      return matchesStatus && matchesQuery;
    });
  }, [query, studentStatusFilter, students]);

  const globalSearch = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return { students: [] as StudentRow[], classes: [] as AcademyClass[] };
    return {
      students: students.filter((student) => studentMatchesContactSearch(student,text)).slice(0, 6),
      classes: academyClasses.filter((item) => [item.name, item.subject, item.room ?? ""].some((value) => value.toLowerCase().includes(text))).slice(0, 6),
    };
  }, [academyClasses, query, students]);

  const selectView = (next: View) => {
    if (profile && !roleViews[profile.role].includes(next)) {
      showToast("이 역할에서는 접근할 수 없는 메뉴예요.");
      return;
    }
    if (next === "assignments") {
      window.sessionStorage.setItem("hansalmae:correction-mode", "management");
      window.dispatchEvent(new Event("hansalmae-correction-mode"));
    }
    setStaffLessonTarget(null);
    setView(next);
    setMobileNav(false);
    setStaffMoreOpen(false);
    setQuery("");
    setSearchOpen(false);
  };

  useEffect(() => {
    if (!user) { setFamilyStudentReady(false); return; }
    setFamilyStudentId(window.localStorage.getItem(`hansalmae:family-student:${user.id}`));
    setFamilyStudentReady(true);
  }, [user]);
  const selectFamilyStudent = useCallback((studentId: string | null) => {
    setFamilyStudentId(studentId);
    if (!user) return;
    const key = `hansalmae:family-student:${user.id}`;
    if (studentId) window.localStorage.setItem(key, studentId);
    else window.localStorage.removeItem(key);
  }, [user]);

  const openStaffLessonTarget = (target: StaffLessonTarget) => {
    setStaffLessonTarget(target);
    setAdminHomeMode("classes");
    setView("dashboard");
    setMobileNav(false);
    setStaffMoreOpen(false);
    setQuery("");
    setSearchOpen(false);
  };

  if (!authReady) return <LoadingScreen />;
  if (!supabase) return <ConfigurationScreen />;
  if (!user)
    return (
      <LoginScreen
        supabase={supabase}
        onSubmit={async (email, password) => {
          setAuthError("");
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) setAuthError("이메일 또는 비밀번호를 확인해 주세요.");
        }}
        error={authError}
      />
    );
  if (!profile) return <AccessPendingScreen email={user.email ?? ""} error={authError} onSignOut={() => void supabase.auth.signOut()} />;
  if (profile.must_change_password) return <ForcedPasswordChange supabase={supabase} onComplete={() => setProfile(current => current ? {...current,must_change_password:false} : current)} />;

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const refreshStudentRegistrationCatalog = async () => {
    const [{ data: classData, error: classError }, { data: schoolData, error: schoolError }] = await Promise.all([supabase.rpc("staff_student_registration_classes"), supabase.rpc("staff_registration_schools")]);
    if (classError || schoolError) {
      showToast(`학생 등록 항목을 불러오지 못했습니다. ${(classError ?? schoolError)?.message ?? "다시 시도해 주세요."}`);
      return false;
    }
    setAcademyClasses((classData ?? []) as AcademyClass[]);
    setAcademySchools((schoolData ?? []) as SchoolOption[]);
    return true;
  };

  const addRegistrationSchool = async (name: string) => {
    const { data, error } = await supabase.rpc("staff_create_school", {
      p_name: name,
    });
    if (error) throw error;
    const { data: schoolData, error: schoolError } = await supabase.rpc("staff_registration_schools");
    if (schoolError) throw schoolError;
    const nextSchools = (schoolData ?? []) as SchoolOption[];
    setAcademySchools(nextSchools);
    return nextSchools.find((item) => item.id === String(data))?.name ?? name.trim();
  };

  const deleteRegistrationSchool = async (id: string) => {
    const { error } = await supabase.rpc("staff_delete_school", {
      p_school_id: id,
    });
    if (error) throw error;
    setAcademySchools((current) => current.filter((item) => item.id !== id));
  };

  const renameRegistrationSchool = async (id: string, name: string) => {
    const { error } = await supabase.rpc("staff_rename_school", { p_school_id: id, p_name: name });
    if (error) throw error;
    const { data: schoolData, error: schoolError } = await supabase.rpc("staff_registration_schools");
    if (schoolError) throw schoolError;
    setAcademySchools((schoolData ?? []) as SchoolOption[]);
  };

  const reorderRegistrationSchools = async (next: SchoolOption[]) => {
    setAcademySchools(next);
    const { error } = await supabase.rpc("save_user_school_order", {
      p_ids: next.map((item) => item.id),
    });
    if (error) throw error;
  };

  const registerStudent = async (values: StudentFormValues) => {
    const { data, error } = await supabase.rpc("staff_register_student_with_guardian", {
      p_name: values.name.trim(),
      p_school: values.school.trim() || null,
      p_grade: values.grade.trim() || null,
      p_phone: values.phone.trim() || null,
      p_status: values.status,
      p_internal_note: values.internalNote.trim() || null,
      p_guardian_name: values.guardianName.trim() || null,
      p_guardian_phone: values.guardianPhone.trim() || null,
    });

    if (error || !data) throw error ?? new Error("student registration returned no data");
    const created = {
      ...(data as unknown as Omit<StudentRow, "enrollments">),
      enrollments: [],
    } as StudentRow;
    const { error: vehicleInfoError } = await supabase
      .from("students")
      .update({
        residence: values.residence.trim() || null,
        vehicle_pickup_location: values.pickupLocation.trim() || null,
        vehicle_dropoff_location: values.dropoffLocation.trim() || null,
      })
      .eq("id", created.id);
    if (vehicleInfoError) throw vehicleInfoError;
    if (values.classIds.length) {
      const { error: enrollmentError } = await supabase.rpc("staff_sync_student_enrollments", { p_student_id: created.id, p_class_ids: values.classIds });
      if (enrollmentError) throw enrollmentError;
      created.enrollments = values.classIds.map((classId) => {
        const selected = academyClasses.find((item) => item.id === classId);
        return {
          class_id: classId,
          status: "active",
          classes: selected ? { name: selected.name, subject: selected.subject } : null,
        };
      });
    }
    setStudents((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name, "ko")));
    setStudentsError("");
    setRegistrationOpen(false);
    setView("students");
    showToast(`${created.name} 학생을 등록했습니다.`);
  };

  const registerClass = async (values: ClassFormValues) => {
    const { data, error } = await supabase
      .from("classes")
      .insert({
        name: values.name.trim(),
        subject: values.subject.trim(),
        subject_id: values.subjectId || null,
        room: values.room.trim() || null,
        color: values.color,
      })
      .select("id, name, subject, subject_id, room, color, active")
      .single();
    if (error) throw error;
    setAcademyClasses((current) => [...current, data as AcademyClass].sort((a, b) => a.name.localeCompare(b.name, "ko")));
    setClassRegistrationOpen(false);
    showToast(`${data.name} 클래스를 등록했습니다.`);
  };

  const saveClassAssignments = async (student: StudentRow, classIds: string[], scheduleIds: string[], base: unknown) => {
    const { error } = await supabase.rpc("staff_save_student_assignment_plan", {
      p_student_id: student.id,
      p_class_ids: classIds,
      p_schedule_ids: scheduleIds,
      p_base: base,
    });
    if (error) throw error;
    const nextEnrollments = classIds.map((classId) => {
      const selected = academyClasses.find((item) => item.id === classId);
      return {
        class_id: classId,
        status: "active" as const,
        classes: selected ? { name: selected.name, subject: selected.subject } : null,
      };
    });
    setStudents((current) => current.map((item) => (item.id === student.id ? { ...item, enrollments: nextEnrollments } : item)));
    showToast(`${student.name} 학생의 수강 클래스 ${classIds.length}개를 저장했습니다.`);
  };

  const openStudentDetails = async (student: StudentRow) => {
    const { data, error } = await supabase.from("students").select("id, name, school, grade, phone, residence, vehicle_pickup_location, vehicle_dropoff_location, status, internal_note").eq("id", student.id).single();
    if (error) {
      showToast("학생 상세 정보를 불러오지 못했습니다.");
      return;
    }
    setStudentDetails({
      id: data.id,
      name: data.name,
      school: data.school ?? "",
      grade: data.grade ?? "",
      phone: data.phone ?? "",
      residence: data.residence ?? "",
      pickupLocation: data.vehicle_pickup_location ?? "",
      dropoffLocation: data.vehicle_dropoff_location ?? "",
      status: data.status,
      internalNote: data.internal_note ?? "",
    });
  };

  const updateStudent = async (values: StudentDetails) => {
    const { data, error } = await supabase.rpc("staff_update_student_profile_with_guardian", {
      p_student_id: values.id,
      p_name: values.name.trim(),
      p_school: values.school.trim() || null,
      p_grade: values.grade.trim() || null,
      p_phone: values.phone.trim() || null,
      p_residence: values.residence.trim() || null,
      p_pickup_location: values.pickupLocation.trim() || null,
      p_dropoff_location: values.dropoffLocation.trim() || null,
      p_status: values.status,
      p_internal_note: values.internalNote.trim() || null,
      p_guardian_name: values.guardianName?.trim() || null,
      p_guardian_phone: values.guardianPhone?.trim() || null,
    });
    if (error) throw error;
    const saved = data as {
      id: string;
      name: string;
      school: string | null;
      grade: string | null;
      status: string;
    };
    setStudents((current) => current.map((student) => (student.id === values.id ? { ...student, ...saved } : student)).sort((a, b) => a.name.localeCompare(b.name, "ko")));
    setStudentDetails(null);
    showToast(`${saved.name} 학생 정보를 수정했습니다.`);
  };

  const deleteStudent = async (student: StudentDetails) => {
    const { error } = await supabase.from("students").delete().eq("id", student.id);
    if (error) throw error;
    setStudents((current) => current.filter((item) => item.id !== student.id));
    setStudentDetails(null);
    showToast(`${student.name} 학생을 삭제했습니다.`);
  };

  const familyAccount = profile.role === "student" || profile.role === "guardian";
  const staffAccount = ["admin","sub_admin","teacher","assistant","manager"].includes(profile.role);
  const signedInDisplayName = accountDisplayName(profile);

  if (familyAccount && familyDesktopUrl) {
    return (
      <main className="family-desktop-shell">
        <iframe className="family-desktop-phone" src={familyDesktopUrl} title={`${roleLabels[profile.role]} 모바일 화면`} />
      </main>
    );
  }

  return (
    <InitialPageGate key={profile.id} fallback={<LoadingScreen/>}><RecordWorkProvider supabase={supabase} profile={profile}><ScheduleReminderProvider supabase={supabase} profile={profile}><main className={`app-shell${familyAccount ? " family-app-shell" : ""}${staffAccount ? " staff-app-shell" : ""}${sidebarCollapsed && !familyAccount ? " sidebar-collapsed" : ""}`}>
      <PushDeviceAccountSync key={user.id} supabase={supabase} />
      {["guardian", "teacher", "sub_admin", "assistant", "admin", "manager"].includes(profile.role) && <GuardianPushPrompt key={`${user.id}:${profile.role}`} supabase={supabase} role={profile.role} />}
      {!familyAccount && (
        <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
          <button className="brand" type="button" onClick={() => selectView("dashboard")} aria-label="홈으로 이동">
            <span className="renewal-brand-symbol" aria-hidden="true">N</span>
            <div>
              <strong>학원 운영노트</strong>
              <span>WORKSPACE</span>
            </div>
          </button>
          <button type="button" className="sidebar-collapse-toggle" onClick={toggleSidebar} aria-label={sidebarCollapsed ? "메뉴 펼치기" : "메뉴 접기"} title={sidebarCollapsed ? "메뉴 펼치기" : "메뉴 접기"}><span>{sidebarCollapsed ? "›" : "‹"}</span><b>{sidebarCollapsed ? "" : "메뉴 접기"}</b></button>
          <SidebarNavigation supabase={supabase} role={profile.role} items={allowedNav} activeView={view} onSelect={selectView} sidebarCollapsed={sidebarCollapsed} />
          <div className="sidebar-bottom">
            <div className="teacher-card">
              <div className="avatar">{profile.display_name.slice(0, 1)}</div>
              <div>
                <b>{signedInDisplayName}</b>
                <span>{roleLabels[profile.role]}</span>
              </div>
              <button className="signout-button" onClick={() => void supabase.auth.signOut()}>
                로그아웃
              </button>
            </div>
          </div>
        </aside>
      )}

      {!familyAccount && mobileNav && <button className="backdrop" aria-label="메뉴 닫기" onClick={() => setMobileNav(false)} />}

      <section className={`workspace${familyAccount ? " family-app-workspace" : ""}`}>
        {familyAccount ? (
          <header className="family-app-topbar">
            <button type="button" className="family-app-brand" onClick={() => selectView("dashboard")} aria-label="한살매 홈으로 이동">
              <b>한살매</b>
              <span>WORKSPACE</span>
            </button>
            <div>
              {profile.role === "guardian" && <AppInstallPrompt placement="topbar" />}
              <NotificationCenter key={user.id} supabase={supabase} role={profile.role} onOpenFamilyReport={(studentId)=>{if(studentId)selectFamilyStudent(studentId);selectView("dashboard")}} onOpenAnnouncement={(announcementId)=>{sessionStorage.setItem("hansalmae:announcement-target",announcementId);selectView("communications");}} />
            </div>
          </header>
        ) : (
          <>
            <header className="staff-app-topbar">
              <button type="button" className="staff-app-brand" onClick={() => selectView("dashboard")} aria-label="한살매 수업노트 홈으로 이동">
                <b>학원 운영노트</b>
              </button>
              <div>
                <NotificationCenter key={user.id} supabase={supabase} role={profile.role} onOpenStaffLesson={openStaffLessonTarget} />
                <button type="button" className="staff-account-button" onClick={() => selectView("my-account")} aria-label="내 계정">
                  <span>{profile.display_name.slice(0, 1)}</span>
                </button>
              </div>
            </header>
            <header className="topbar">
              <button className="menu-button" aria-label="메뉴 열기" onClick={() => setMobileNav(true)}>
                ☰
              </button>
              <div className="global-search">
                <div className="search-wrap">
                  <span>⌕</span>
                  <input
                    value={query}
                    onFocus={() => setSearchOpen(true)}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSearchOpen(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setSearchOpen(false);
                      if (event.key === "Enter") {
                        const firstStudent = globalSearch.students[0];
                        const firstClass = globalSearch.classes[0];
                        if (firstStudent) {
                          void openStudentDetails(firstStudent);
                          setSearchOpen(false);
                        } else if (firstClass) {
                          selectView("schedule");
                          showToast(`${firstClass.name} 클래스를 시간표에서 확인해 주세요.`);
                        }
                      }
                    }}
                    placeholder="학생·클래스·전화번호 검색" aria-label="학생·클래스·전화번호 검색"
                  />
                </div>
                {searchOpen && query.trim() && (
                  <div className="global-search-results">
                    {globalSearch.students.map((student) => (
                      <button
                        key={student.id}
                        onClick={() => {
                          void openStudentDetails(student);
                          setSearchOpen(false);
                        }}
                      >
                        <i>{student.name.slice(0, 1)}</i>
                        <span>
                          <b>{student.name}</b>
                          <small>{[student.school, student.grade].filter(Boolean).join(" · ") || "학생"}</small>
                        </span>
                        <em>학생 보기</em>
                      </button>
                    ))}
                    {globalSearch.classes.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          selectView("schedule");
                          showToast(`${item.name} 클래스를 시간표에서 확인해 주세요.`);
                        }}
                      >
                        <i style={{ color: item.color }}>▦</i>
                        <span>
                          <b>{item.name}</b>
                          <small>
                            {item.subject}
                            {item.room ? ` · ${item.room}` : ""}
                          </small>
                        </span>
                        <em>시간표 보기</em>
                      </button>
                    ))}
                    {!globalSearch.students.length && !globalSearch.classes.length && <p>검색 결과가 없습니다.</p>}
                  </div>
                )}
              </div>
              {(profile.role === "admin" || profile.role === "sub_admin" || profile.role === "teacher" || profile.role === "manager") && (
                <button className="primary small" onClick={() => void refreshStudentRegistrationCatalog().then((ready) => ready && setRegistrationOpen(true))}>
                  ＋ 학생 등록
                </button>
              )}
              <NotificationCenter key={user.id} supabase={supabase} role={profile.role} onOpenStaffLesson={openStaffLessonTarget} />
            </header>
          </>
        )}

        <div className={`content${familyAccount ? " family-app-content" : ""}${staffLessonTarget ? " staff-lesson-deep-link" : ""}`}>
          {staffAccount && (view === "dashboard" || view === "assignments" || view === "alimtalk") && <RecordWorkPanel key={view} expanded={view === "alimtalk"} />}
          {familyAccount && !familyStudentReady && <FamilyLoading/>}
          {view === "dashboard" && staffAccount && !staffLessonTarget && <StaffMobileHomeHero supabase={supabase} role={profile.role} displayName={signedInDisplayName} activeStudentCount={students.filter(isActiveStudent).length} studentsLoading={studentsLoading} onNavigate={selectView} onRegister={() => void refreshStudentRegistrationCatalog().then((ready) => ready && setRegistrationOpen(true))} />}
          {view === "dashboard" && profile.role === "admin" && (
            <>
              <div className="admin-home-switch">
                <button className={adminHomeMode === "operations" ? "active" : ""} onClick={() => setAdminHomeMode("operations")}>
                  학원 운영
                </button>
                <button className={adminHomeMode === "classes" ? "active" : ""} onClick={() => setAdminHomeMode("classes")}>
                  내 수업
                </button>
              </div>
              {adminHomeMode === "operations" ? <Dashboard supabase={supabase} profile={profile} activeStudentCount={students.filter(isActiveStudent).length} studentsLoading={studentsLoading} onNavigate={selectView} /> : <TeacherClassWorkspace supabase={supabase} profile={profile} lessonTarget={staffLessonTarget} onClassesChanged={() => void refreshStudentRegistrationCatalog()} />}
            </>
          )}
          {view === "dashboard" && (profile.role === "sub_admin" || profile.role === "teacher" || profile.role === "manager") && <TeacherClassWorkspace supabase={supabase} profile={profile} lessonTarget={staffLessonTarget} onClassesChanged={() => void refreshStudentRegistrationCatalog()} />}
          {familyStudentReady && view === "dashboard" && (profile.role === "student" || profile.role === "guardian") && <Dashboard supabase={supabase} profile={profile} activeStudentCount={students.filter(isActiveStudent).length} studentsLoading={studentsLoading} onNavigate={selectView} familyStudentId={familyStudentId} onFamilyStudentChange={selectFamilyStudent} />}
          {view === "students" && (
            <div className="student-page-layout">
              {profile.role === "admin" && <GradeProgressionBoard supabase={supabase} onChanged={() => window.location.reload()} />}
              {profile.role === "admin" && <StudentLifecycleDashboard supabase={supabase} filter={studentStatusFilter} onFilter={setStudentStatusFilter} />}
              <Students rows={filteredStudents} allRows={students} total={students.length} statusFilter={studentStatusFilter} onStatusFilter={setStudentStatusFilter} loading={studentsLoading} error={studentsError} query={query} setQuery={setQuery} onRegister={() => void refreshStudentRegistrationCatalog().then((ready) => ready && setRegistrationOpen(true))} onOpen={openStudentDetails} />
            </div>
          )}
          {view === "bulk-import" && <BulkImportBoard supabase={supabase} />}
          {view === "bulk-accounts" && <BulkAccountBoard supabase={supabase} />}
          {view === "guide" && <BulkRegistrationGuide onNavigate={selectView} />}
          {view === "class-management" && <TeacherClassWorkspace supabase={supabase} profile={profile} manageOnly onClassesChanged={() => void refreshStudentRegistrationCatalog()} />}
          {view === "timetable-planner" && (profile.role === "admin" || profile.role === "sub_admin") && <TimetablePlanner key={profile.id} supabase={supabase} />}
          {view === "schedule" && (["admin","sub_admin","teacher","manager"].includes(profile.role) ? <TeacherScheduleHub supabase={supabase} profile={profile} initialTab="all" onStudentOpen={studentId=>{const student=students.find(item=>item.id===studentId);if(student)void openStudentDetails(student);else showToast("학생 정보를 찾지 못했습니다.");}} /> : familyStudentReady ? <FamilyScheduleView key={`${profile.id}:${familyStudentId??"default"}`} supabase={supabase} profile={profile} studentId={familyStudentId} onStudentChange={selectFamilyStudent} /> : null)}
          {view === "corrections" && <TeacherScheduleHub supabase={supabase} profile={profile} initialTab="correction" />}
          {view === "transport" && <TeacherScheduleHub supabase={supabase} profile={profile} initialTab="vehicle" />}
          {view === "attendance" && (["admin","sub_admin","teacher","manager"].includes(profile.role) ? <AttendanceBoard supabase={supabase} /> : <SimplePanel title="출결·보강" description="내 수업의 출결 기록을 확인합니다." items={["출결 기록은 담당 선생님이 입력합니다."]} />)}
          {view === "makeups" && <MakeupBoard supabase={supabase} />}
          {view === "assignments" && <AssignmentBoard supabase={supabase} />}
          {view === "vocabulary-tests" && <VocabularyTestGenerator supabase={supabase} profile={profile} />}
          {view === "alimtalk" && (profile.role === "admin" || profile.role === "sub_admin") && <AlimtalkSendCenter supabase={supabase} students={students} />}
          {familyStudentReady && view === "reports" && familyAccount && <FamilySummaryReportView key={`${profile.id}:${familyStudentId??"default"}`} supabase={supabase} profile={profile} studentId={familyStudentId} onStudentChange={selectFamilyStudent} />}
          {familyStudentReady && view === "calendar" && (profile.role === "student" || profile.role === "guardian") && <FamilyCalendarView key={`${profile.id}:${familyStudentId??"default"}`} supabase={supabase} profile={profile} studentId={familyStudentId} onStudentChange={selectFamilyStudent} />}
          {familyStudentReady && view === "grades" && (profile.role === "student" || profile.role === "guardian") && <FamilyGradesView key={`${profile.id}:${familyStudentId??"default"}`} supabase={supabase} profile={profile} studentId={familyStudentId} onStudentChange={selectFamilyStudent} />}
          {view === "consultations" && <ConsultationBoard supabase={supabase} />}
          {view === "communications" && <CommunicationBoard supabase={supabase} role={profile.role} />}
          {view === "exam-library" && <ExamLibrary supabase={supabase} profile={profile} />}
          {view === "tuition" && <TuitionBoard supabase={supabase} />}
          {view === "expenses" && profile.role === "admin" && <ExpenseBoard supabase={supabase} />}
          {view === "analytics" && <OperationsAnalytics supabase={supabase} onNavigate={selectView} />}
          {view === "backup" && <BackupBoard supabase={supabase} />}
          {view === "settings" && (
            <>
              <SettingsBoard supabase={supabase} />
              <AccountDeletionPanel supabase={supabase} />
            </>
          )}
          {view === "audit" && <OperationsAnalytics supabase={supabase} onNavigate={selectView} />}
          {view === "my-account" && <MyAccount supabase={supabase} profile={profile} email={user.email ?? ""} onProfileUpdated={(displayName) => setProfile((current) => (current ? { ...current, display_name: displayName } : current))} />}
        </div>
        {familyAccount && <FamilyBottomNavigation role={profile.role === "guardian" ? "guardian" : "student"} activeView={view} onSelect={selectView} onMore={() => setFamilyMoreOpen(true)} />}
        {staffAccount && <StaffBottomNavigation role={profile.role} activeView={view} onSelect={selectView} onMore={() => setStaffMoreOpen(true)} />}
      </section>
      {familyAccount && familyMoreOpen && (
        <FamilyMoreSheet
          activeView={view}
          displayName={signedInDisplayName}
          role={profile.role === "guardian" ? "guardian" : "student"}
          onSelect={(nextView) => {
            setFamilyMoreOpen(false);
            selectView(nextView);
          }}
          onClose={() => setFamilyMoreOpen(false)}
          onSignOut={() => {
            setFamilyMoreOpen(false);
            setView("dashboard");
            void supabase.auth.signOut();
          }}
        />
      )}
      {staffAccount && staffMoreOpen && <StaffMoreSheet items={allowedNav} activeView={view} displayName={signedInDisplayName} role={profile.role} onSelect={selectView} onClose={() => setStaffMoreOpen(false)} onSignOut={() => { setStaffMoreOpen(false); setView("dashboard"); void supabase.auth.signOut(); }} />}
      {registrationOpen && <StudentRegistrationModal classes={academyClasses} schools={academySchools} onAddSchool={addRegistrationSchool} onRenameSchool={renameRegistrationSchool} onDeleteSchool={deleteRegistrationSchool} onReorderSchools={reorderRegistrationSchools} onClose={() => setRegistrationOpen(false)} onSubmit={registerStudent} />}
      {classRegistrationOpen && <ClassRegistrationModal subjects={academySubjects} onClose={() => setClassRegistrationOpen(false)} onSubmit={registerClass} />}
      {enrollmentStudent && <EnrollmentModal supabase={supabase} student={enrollmentStudent} classes={academyClasses} subjects={academySubjects} onClose={() => setEnrollmentStudent(null)} onSubmit={(classIds, scheduleIds, base) => saveClassAssignments(enrollmentStudent, classIds, scheduleIds, base)} />}
      {studentDetails && (
        <StudentDetailHub
          supabase={supabase}
          student={studentDetails}
          rosterStudent={students.find((item) => item.id === studentDetails.id)}
          timetable={studentTimetables[studentDetails.id] ?? []}
          onClose={() => setStudentDetails(null)}
          onUpdate={updateStudent}
          onDelete={deleteStudent}
          onAssign={(student) => {
            setStudentDetails(null);
            setEnrollmentStudent(student as StudentRow);
          }}
          onLifecycleUpdated={(status) => {
            setStudentDetails((current) => (current ? { ...current, status } : current));
            setStudents((current) =>
              current.map((item) =>
                item.id === studentDetails.id
                  ? {
                      ...item,
                      status,
                      enrollments:
                        status === "active"
                          ? item.enrollments
                          : item.enrollments.map((enrollment) =>
                              enrollment.status === "active"
                                ? {
                                    ...enrollment,
                                    status: status === "paused" ? "paused" : "completed",
                                  }
                                : enrollment,
                            ),
                    }
                  : item,
              ),
            );
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main></ScheduleReminderProvider></RecordWorkProvider></InitialPageGate>
  );
}

function FamilyBottomNavigation({ role, activeView, onSelect, onMore }: { role: "student" | "guardian"; activeView: View; onSelect: (view: View) => void; onMore: () => void }) {
  const items: { id: View; label: string }[] = [
    { id: "dashboard", label: "홈" },
    { id: "schedule", label: "정규시간표" },
    { id: "calendar", label: "학습캘린더" },
    { id: "grades", label: "성적확인" },
    { id: "reports", label: "리포트" },
  ];
  return (
    <nav className="family-bottom-nav" aria-label="학생·학부모 주요 메뉴">
      {items.map((item) => (
        <button type="button" key={item.id} className={activeView === item.id ? "active" : ""} aria-current={activeView === item.id ? "page" : undefined} onClick={() => onSelect(item.id)}>
          <HansalmaeIcon name={viewIcon[item.id]} size={21} />
          <span>{item.label}</span>
        </button>
      ))}
      <button type="button" className={activeView === "my-account" ? "active" : ""} aria-current={activeView === "my-account" ? "page" : undefined} onClick={onMore} aria-label="더보기 메뉴 열기">
        <HansalmaeIcon name="menu" size={21} />
        <span>더보기</span>
      </button>
    </nav>
  );
}

function FamilyMoreSheet({ activeView, displayName, role, onSelect, onClose, onSignOut }: { activeView: View; displayName: string; role: "student" | "guardian"; onSelect: (view: View) => void; onClose: () => void; onSignOut: () => void }) {
  return (
    <div className="family-more-layer" role="presentation">
      <button type="button" className="family-more-backdrop" aria-label="더보기 메뉴 닫기" onClick={onClose} />
      <section className="family-more-sheet" role="dialog" aria-modal="true" aria-labelledby="family-more-title">
        <div className="family-more-handle" />
        <header>
          <div>
            <p>한살매 수업노트</p>
            <h2 id="family-more-title">더보기</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="닫기">×</button>
        </header>
        <div className="family-more-profile">
          <i>{displayName.slice(0, 1)}</i>
          <span>
            <b>{displayName}</b>
            <small>{role === "guardian" ? "학부모" : "학생"} 계정</small>
          </span>
        </div>
        <div className="family-more-menu">
          <button type="button" className={activeView === "communications" ? "active" : ""} onClick={() => onSelect("communications")}>
            <i><HansalmaeIcon name="notice" size={21} /></i>
            <span>
              <b>학원 공지</b>
              <small>학원에서 전달한 안내를 모아 확인해요.</small>
            </span>
            <em>›</em>
          </button>
          <button type="button" className={activeView === "my-account" ? "active" : ""} onClick={() => onSelect("my-account")}>
            <i><HansalmaeIcon name="user" size={21} /></i>
            <span>
              <b>내 정보</b>
              <small>계정 정보와 로그인 보안을 관리해요.</small>
            </span>
            <em>›</em>
          </button>
          {role === "guardian" && <KakaoInstallButtonRecovery />}
        </div>
        <button type="button" className="family-more-signout" onClick={onSignOut}>
          <span><HansalmaeIcon name="logout" size={16} /></span>
          로그아웃
        </button>
      </section>
    </div>
  );
}

function StaffMobileHomeHero({ supabase, role, displayName, activeStudentCount, studentsLoading, onNavigate, onRegister }: { supabase: SupabaseClient; role: UserRole; displayName: string; activeStudentCount: number; studentsLoading: boolean; onNavigate: (view: View) => void; onRegister: () => void }) {
  const greeting = useMobileGreeting();
  const [todayClasses, setTodayClasses] = useState<LiveTodayClass[] | null>(null);
  const [makeupItems, setMakeupItems] = useState<MobileMakeupItem[] | null>(null);
  const [vehicleSummary, setVehicleSummary] = useState<MobileVehicleSummary | null>(null);
  const [adminSummary, setAdminSummary] = useState<MobileAdminSummary | null>(null);
  const [assistantSummary, setAssistantSummary] = useState<AssistantCorrectionSummary | null>(null);
  useEffect(() => {
    if (role !== "teacher" && role !== "sub_admin" && role !== "admin") return;
    let active = true;
    void Promise.all([supabase.rpc("staff_dashboard_live"), supabase.rpc("absence_makeup_board")]).then(([dashboardResult, makeupResult]) => {
      if (!active) return;
      setTodayClasses(dashboardResult.error ? [] : ((dashboardResult.data as LiveDashboard | null)?.todayClasses ?? []));
      const makeupData = makeupResult.data as { items?: MobileMakeupItem[] } | null;
      setMakeupItems(makeupResult.error ? [] : (makeupData?.items ?? []));
    });
    return () => {
      active = false;
    };
  }, [role, supabase]);
  useEffect(() => {
    if (role !== "assistant") return;
    let active = true;
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    void supabase.rpc("correction_day_board", { p_date: date }).then(({ data, error }) => {
      if (!active) return;
      const assignments = error ? [] : (((data as { assignments?: { studentId: string; subject: string; closedDates?:string[] }[] } | null)?.assignments) ?? []);
      const unique = [...new Map(assignments.filter(item=>!item.closedDates?.includes(date)).map((item) => [`${item.studentId}-${item.subject}`, item])).values()];
      setAssistantSummary({
        total: unique.length,
        korean: unique.filter((item) => item.subject === "국어").length,
        english: unique.filter((item) => item.subject === "영어").length,
        math: unique.filter((item) => item.subject === "수학").length,
      });
    });
    return () => { active = false; };
  }, [role, supabase]);
  useEffect(() => {
    if (role !== "admin") return;
    let active = true;
    const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(new Date());
    void Promise.all([
      supabase.rpc("admin_password_reset_board"),
      supabase.rpc("admin_account_invite_board"),
      supabase.rpc("tuition_board", { p_month: `${month}-01` }),
      supabase.rpc("consultation_dashboard_count"),
      supabase.rpc("admin_grade_progression_board"),
    ]).then(([requestsResult, invitesResult, tuitionResult, consultationResult, progressionResult]) => {
      if (!active) return;
      const requests = requestsResult.error ? [] : ((requestsResult.data ?? []) as unknown[]);
      const invites = invitesResult.error ? [] : (((invitesResult.data as { invites?: { status: string }[] } | null)?.invites ?? []));
      const charges = tuitionResult.error ? [] : (((tuitionResult.data as { items?: { balance: number; status: string }[] } | null)?.items ?? []));
      const consultations = consultationResult.error ? null : (consultationResult.data as ConsultationCount | null);
      setAdminSummary({
        accountRequests: requests.length + invites.filter((item) => item.status === "active").length,
        unpaidStudents: charges.filter((item) => item.balance > 0 && item.status !== "waived").length,
        overdueConsultations: consultations?.overdue ?? 0,
        gradeTransitions: progressionResult.error ? 0 : Number((progressionResult.data as { pendingCount?:number } | null)?.pendingCount ?? 0),
      });
    });
    return () => { active = false; };
  }, [role, supabase]);
  useEffect(() => {
    if (role !== "manager") return;
    let active = true;
    const weekdayName = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", weekday: "short" }).format(new Date());
    const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri"].indexOf(weekdayName) + 1;
    if (weekday < 1) {
      setVehicleSummary({ pickup: 0, dropoff: 0, excluded: 0, missingLocations: 0, hasNote: false, nextTime: null });
      return;
    }
    void Promise.all([
      supabase.rpc("staff_auto_vehicle_schedule"),
      supabase.rpc("staff_manual_vehicle_data"),
      supabase.from("vehicle_schedule_notes").select("note").eq("weekday", weekday).maybeSingle(),
    ]).then(([autoResult, manualResult, noteResult]) => {
      if (!active) return;
      const autoRows = (autoResult.error ? [] : (autoResult.data ?? [])) as MobileVehicleRow[];
      const manualRows = (manualResult.error ? [] : ((manualResult.data as { assignments?: MobileManualVehicleRow[] } | null)?.assignments ?? []));
      const todayRows = autoRows.filter((item) => item.weekday === weekday);
      const activeDirections = new Set<string>();
      const times: string[] = [];
      let pickup = 0;
      let dropoff = 0;
      let excluded = 0;
      let missingLocations = 0;
      todayRows.forEach((item) => {
        if (item.pickupTime) {
          if (item.pickupExcluded) excluded += 1;
          else { pickup += 1; activeDirections.add(`${item.studentId}-pickup`); times.push(item.pickupTime.slice(0, 5)); if (!item.pickupLocation) missingLocations += 1; }
        }
        if (item.dropoffTime) {
          if (item.dropoffExcluded) excluded += 1;
          else { dropoff += 1; activeDirections.add(`${item.studentId}-dropoff`); times.push(item.dropoffTime.slice(0, 5)); if (!item.dropoffLocation) missingLocations += 1; }
        }
      });
      manualRows.filter((item) => item.weekday === weekday).forEach((item) => {
        const key = `${item.studentId}-${item.direction}`;
        if (activeDirections.has(key)) return;
        activeDirections.add(key);
        if (item.direction === "pickup") pickup += 1;
        else dropoff += 1;
        times.push(item.time.slice(0, 5));
      });
      const currentTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
      const nextTime = times.sort().find((time) => time >= currentTime) ?? null;
      setVehicleSummary({ pickup, dropoff, excluded, missingLocations, hasNote: Boolean(!noteResult.error && noteResult.data?.note?.trim()), nextTime });
    });
    return () => { active = false; };
  }, [role, supabase]);
  const activeMakeups = makeupItems?.filter((item) => item.status !== "cancelled") ?? [];
  const absenceCount = activeMakeups.filter((item) => (item.recordKind ?? "absence") === "absence").length;
  const waitingCount = activeMakeups.filter((item) => item.status !== "scheduled" && item.status !== "completed").length;
  const scheduledCount = activeMakeups.filter((item) => item.status === "scheduled").length;
  const actions =
    role === "admin"
      ? [
          { id: "students" as View, label: "학생 관리", tone: "blue" },
          { id: "class-management" as View, label: "클래스", tone: "wine" },
          { id: "schedule" as View, label: "시간표", tone: "green" },
          { id: "makeups" as View, label: "결석·보강", tone: "violet" },
          { id: "corrections" as View, label: "첨삭 시간표", tone: "gray" },
          { id: "assignments" as View, label: "첨삭 관리", tone: "wine" },
          { id: "vocabulary-tests" as View, label: "단어 시험 출제", tone: "violet" },
          { id: "consultations" as View, label: "상담", tone: "blue" },
          { id: "transport" as View, label: "차량 운행", tone: "green" },
          { id: "tuition" as View, label: "원비 정산", tone: "amber" },
          { id: "analytics" as View, label: "운영 현황", tone: "gray" },
          { id: "alimtalk" as View, label: "알림톡 발송", tone: "wine" },
        ]
      : role === "sub_admin"
        ? [
            { id: "class-management" as View, label: "내 수업", tone: "blue" },
            { id: "schedule" as View, label: "시간표", tone: "green" },
            { id: "corrections" as View, label: "첨삭 시간표", tone: "amber" },
            { id: "consultations" as View, label: "상담", tone: "wine" },
            { id: "makeups" as View, label: "결석·보강", tone: "gray" },
            { id: "assignments" as View, label: "첨삭 관리", tone: "blue" },
            { id: "transport" as View, label: "차량 운행", tone: "violet" },
            { id: "students" as View, label: "학생", tone: "amber" },
            { id: "alimtalk" as View, label: "알림톡 발송", tone: "wine" },
            { id: "communications" as View, label: "공지·문자 발송", tone: "blue" },
          ]
      : role === "assistant"
        ? [
            { id: "assignments" as View, label: "첨삭 관리", tone: "wine" },
            { id: "corrections" as View, label: "첨삭 시간표", tone: "amber" },
            { id: "vocabulary-tests" as View, label: "단어 시험 출제", tone: "violet" },
            { id: "my-account" as View, label: "내 계정", tone: "gray" },
          ]
      : role === "manager"
        ? [
            { id: "class-management" as View, label: "내 수업", tone: "blue" },
            { id: "schedule" as View, label: "시간표", tone: "green" },
            { id: "transport" as View, label: "차량 운행", tone: "amber" },
            { id: "consultations" as View, label: "상담", tone: "wine" },
            { id: "makeups" as View, label: "결석·보강", tone: "gray" },
            { id: "assignments" as View, label: "첨삭 관리", tone: "blue" },
            { id: "students" as View, label: "학생", tone: "violet" },
          ]
      : [
          { id: "class-management" as View, label: "내 수업", tone: "blue" },
          { id: "schedule" as View, label: "시간표", tone: "green" },
          { id: "corrections" as View, label: "첨삭 시간표", tone: "amber" },
          { id: "consultations" as View, label: "상담", tone: "wine" },
          { id: "makeups" as View, label: "결석·보강", tone: "gray" },
          { id: "assignments" as View, label: "첨삭 관리", tone: "blue" },
          { id: "transport" as View, label: "차량 운행", tone: "violet" },
          { id: "students" as View, label: "학생", tone: "amber" },
        ];
  return (
    <section className={`staff-mobile-home ${role === "assistant" ? "assistant-home" : ""}`} aria-label={role === "assistant" ? "조교 업무 홈" : role === "sub_admin" ? "부관리자 업무 홈" : "모바일 업무 홈"}>
      <div className="staff-mobile-welcome">
        <p>한살매 수업노트</p>
        <h1>{greeting}</h1>
      </div>
      <div className="staff-mobile-profile-card">
        <i aria-hidden="true">{displayName.slice(0, 1)}</i>
        <div>
          <b>{displayName}</b>
          <span>{roleLabels[role]}</span>
          <small>{role === "assistant" ? "첨삭 업무 전용 계정" : role === "sub_admin" ? `담당 수업 · 발송 관리 · 재원 학생 ${studentsLoading ? "…" : activeStudentCount}명` : `재원 학생 ${studentsLoading ? "…" : activeStudentCount}명`}</small>
        </div>
        <button type="button" onClick={role === "admin" ? onRegister : () => onNavigate(role === "assistant" ? "my-account" : "students")}>
          <HansalmaeIcon name={role === "admin" ? "plus" : role === "assistant" ? "user" : "students"} size={19} />
          <span>{role === "admin" ? "학생 등록" : role === "assistant" ? "내 계정" : "학생 보기"}</span>
        </button>
      </div>
      {role === "admin" && <MobileConsultationSearch supabase={supabase} />}
      {role === "assistant" && (
        <div className="assistant-desktop-summary" aria-label="오늘 첨삭 현황">
          <div>
            <span>오늘 첨삭</span>
            <strong>{assistantSummary ? assistantSummary.total : "…"}<small>명</small></strong>
            <p>오늘 예정된 첨삭 학생을 확인하고 바로 기록하세요.</p>
          </div>
          <dl>
            <div><dt>국어</dt><dd>{assistantSummary ? assistantSummary.korean : "…"}<small>명</small></dd></div>
            <div><dt>영어</dt><dd>{assistantSummary ? assistantSummary.english : "…"}<small>명</small></dd></div>
            <div><dt>수학</dt><dd>{assistantSummary ? assistantSummary.math : "…"}<small>명</small></dd></div>
          </dl>
        </div>
      )}
      <div className={`staff-mobile-quick-links ${role === "assistant" ? "compact" : ""}`}>
        {actions.map((item) => (
          <button type="button" className={`assistant-action-${item.id}`} key={item.id} onClick={() => onNavigate(item.id)}>
            <i className={item.tone}>
              <HansalmaeIcon name={item.id === "corrections" ? "calendar" : viewIcon[item.id]} size={22} />
            </i>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      {(role === "teacher" || role === "sub_admin") && (
        <div className="staff-mobile-glance" aria-label="오늘 수업과 결석 보강 요약">
          <button type="button" className="staff-mobile-glance-card schedule" onClick={() => onNavigate("schedule")}>
            <header><span>오늘 수업</span><HansalmaeIcon name={viewIcon.schedule} size={17} /></header>
            <div className="staff-mobile-class-list">
              {todayClasses === null ? <p>시간표 확인 중…</p> : todayClasses.length ? todayClasses.slice(0, 3).map((item) => (
                <span key={item.id}><time>{item.time.slice(0, 5)}</time><i style={{ background: item.color }} /><b>{item.name}</b></span>
              )) : <p>오늘 수업이 없어요</p>}
            </div>
            <small>{todayClasses && todayClasses.length > 3 ? `외 ${todayClasses.length - 3}개 수업` : "시간표 전체보기 ›"}</small>
          </button>
          <button type="button" className="staff-mobile-glance-card makeup" onClick={() => onNavigate("makeups")}>
            <header><span>결석·보강</span><HansalmaeIcon name={viewIcon.makeups} size={17} /></header>
            {makeupItems === null ? <p className="staff-mobile-glance-loading">내역 확인 중…</p> : (
              <div className="staff-mobile-makeup-counts">
                <span><small>전체 결석</small><b>{absenceCount}</b></span>
                <span className={waitingCount ? "attention" : ""}><small>보강 대기</small><b>{waitingCount}</b></span>
                <span><small>예약</small><b>{scheduledCount}</b></span>
              </div>
            )}
            <small>담당 클래스 확인 ›</small>
          </button>
        </div>
      )}
      {role === "admin" && (
        <div className="staff-mobile-glance" aria-label="오늘 전체 수업과 운영 확인 요약">
          <button type="button" className="staff-mobile-glance-card admin-schedule" onClick={() => onNavigate("schedule")}>
            <header><span>오늘 전체 수업</span><HansalmaeIcon name={viewIcon.schedule} size={17} /></header>
            <div className="staff-mobile-class-list">
              {todayClasses === null ? <p>전체 시간표 확인 중…</p> : todayClasses.length ? todayClasses.slice(0, 3).map((item) => (
                <span key={item.id}><time>{item.time.slice(0, 5)}</time><i style={{ background: item.color }} /><b>{item.name}</b></span>
              )) : <p>오늘 등록된 수업이 없어요</p>}
            </div>
            <small>{todayClasses && todayClasses.length > 3 ? `전체 ${todayClasses.length}개 수업 · 더보기 ›` : "전체 시간표 보기 ›"}</small>
          </button>
          <button type="button" className="staff-mobile-glance-card admin-operations" onClick={() => onNavigate(adminSummary?.gradeTransitions ? "students" : "analytics")}>
            <header><span>운영 확인</span><HansalmaeIcon name={viewIcon.analytics} size={17} /></header>
            {adminSummary === null || makeupItems === null ? <p className="staff-mobile-glance-loading">운영 항목 확인 중…</p> : (
              <div className="staff-mobile-operation-counts">
                <span className={waitingCount ? "attention" : ""}><small>보강 대기</small><b>{waitingCount}</b></span>
                <span className={adminSummary.accountRequests ? "attention" : ""}><small>계정 요청</small><b>{adminSummary.accountRequests}</b></span>
                <span className={adminSummary.unpaidStudents ? "attention" : ""}><small>미납 학생</small><b>{adminSummary.unpaidStudents}</b></span>
                <span className={adminSummary.overdueConsultations ? "attention" : ""}><small>장기 미상담</small><b>{adminSummary.overdueConsultations}</b></span>
                <span className={adminSummary.gradeTransitions ? "attention" : ""}><small>학년 승인</small><b>{adminSummary.gradeTransitions}</b></span>
              </div>
            )}
            <small>{adminSummary?.gradeTransitions ? "학년 전환 승인하기 ›" : "학원 운영 전체보기 ›"}</small>
          </button>
        </div>
      )}
      {role === "manager" && (
        <div className="staff-mobile-glance" aria-label="오늘 차량 운행과 전달사항 요약">
          <button type="button" className="staff-mobile-glance-card vehicle" onClick={() => onNavigate("transport")}>
            <header><span>오늘 차량 운행</span><HansalmaeIcon name={viewIcon.transport} size={17} /></header>
            {vehicleSummary === null ? <p className="staff-mobile-glance-loading">운행표 확인 중…</p> : (
              <div className="staff-mobile-vehicle-counts">
                <span><small>등원</small><b>{vehicleSummary.pickup}명</b></span>
                <span><small>하원</small><b>{vehicleSummary.dropoff}명</b></span>
                <p>{vehicleSummary.nextTime ? `다음 운행 ${vehicleSummary.nextTime}` : "오늘 남은 운행이 없어요"}</p>
              </div>
            )}
            <small>차량 운행표 보기 ›</small>
          </button>
          <button type="button" className="staff-mobile-glance-card vehicle-alert" onClick={() => onNavigate("transport")}>
            <header><span>확인할 전달사항</span><HansalmaeIcon name="notice" size={17} /></header>
            {vehicleSummary === null ? <p className="staff-mobile-glance-loading">전달사항 확인 중…</p> : (
              <div className="staff-mobile-makeup-counts">
                <span className={vehicleSummary.excluded ? "attention" : ""}><small>차량 제외</small><b>{vehicleSummary.excluded}</b></span>
                <span className={vehicleSummary.missingLocations ? "attention" : ""}><small>위치 미입력</small><b>{vehicleSummary.missingLocations}</b></span>
                <span><small>운행 메모</small><b>{vehicleSummary.hasNote ? "있음" : "없음"}</b></span>
              </div>
            )}
            <small>전달사항 확인 ›</small>
          </button>
        </div>
      )}
    </section>
  );
}


function StaffBottomNavigation({ role, activeView, onSelect, onMore }: { role: UserRole; activeView: View; onSelect: (view: View) => void; onMore: () => void }) {
  const items: { id: View; label: string }[] =
    role === "admin"
      ? [
          { id: "dashboard", label: "홈" },
          { id: "students", label: "학생" },
          { id: "schedule", label: "시간표" },
          { id: "analytics", label: "학원 운영" },
        ]
      : role === "assistant" ? [
          { id: "dashboard", label: "홈" },
          { id: "assignments", label: "첨삭 관리" },
          { id: "corrections", label: "첨삭 시간표" },
          { id: "my-account", label: "내 계정" },
        ] : role === "sub_admin" ? [
          { id: "dashboard", label: "홈" },
          { id: "students", label: "학생" },
          { id: "schedule", label: "시간표" },
          { id: "alimtalk", label: "알림톡" },
        ] : [
          { id: "dashboard", label: "홈" },
          { id: "class-management", label: "내 수업" },
          { id: "schedule", label: "시간표" },
          { id: "attendance", label: "출결" },
        ];
  return (
    <nav className="staff-bottom-nav" aria-label={`${roleLabels[role]} 주요 메뉴`}>
      {items.map((item) => (
        <button type="button" key={item.id} className={activeView === item.id ? "active" : ""} aria-current={activeView === item.id ? "page" : undefined} onClick={() => onSelect(item.id)}>
          <HansalmaeIcon name={item.id === "corrections" ? "calendar" : viewIcon[item.id]} size={21} />
          <span>{item.label}</span>
        </button>
      ))}
      <button type="button" onClick={onMore} aria-label="전체 메뉴 열기">
        <HansalmaeIcon name="menu" size={21} />
        <span>전체</span>
      </button>
    </nav>
  );
}

function StaffMoreSheet({ items, activeView, displayName, role, onSelect, onClose, onSignOut }: { items: typeof nav; activeView: View; displayName: string; role: UserRole; onSelect: (view: View) => void; onClose: () => void; onSignOut: () => void }) {
  const mobileMenuByRole: Record<UserRole, View[]> = {
    admin: ["exam-library", "dashboard", "students", "class-management", "schedule", "corrections", "transport", "makeups", "assignments", "vocabulary-tests", "consultations", "communications", "tuition", "expenses", "analytics", "alimtalk", "backup", "settings"],
    sub_admin: ["exam-library", "dashboard", "students", "class-management", "schedule", "corrections", "transport", "attendance", "makeups", "assignments", "vocabulary-tests", "consultations", "alimtalk", "communications", "my-account"],
    manager: ["dashboard", "students", "class-management", "schedule", "corrections", "transport", "makeups", "assignments", "consultations"],
    teacher: ["exam-library", "dashboard", "students", "class-management", "schedule", "corrections", "transport", "makeups", "assignments", "consultations"],
    assistant: ["dashboard", "assignments", "corrections", "vocabulary-tests", "my-account"],
    student: [],
    guardian: [],
  };
  const mobileLabels: Partial<Record<View, string>> = {
    "class-management": "클래스 관리",
    schedule: "시간표 허브",
    corrections: "첨삭 시간표",
    makeups: "결석·보강",
    assignments: "첨삭 관리",
  };
  const visibleItems = items
    .filter((item) => mobileMenuByRole[role].includes(item.id))
    .map((item) => ({ ...item, label: mobileLabels[item.id] ?? item.label }));
  return (
    <div className="staff-sheet-layer" role="presentation">
      <button type="button" className="staff-sheet-backdrop" aria-label="전체 메뉴 닫기" onClick={onClose} />
      <section className="staff-more-sheet" role="dialog" aria-modal="true" aria-labelledby="staff-menu-title">
        <div className="staff-sheet-handle" />
        <header>
          <div>
            <p>한살매 수업노트</p>
            <h2 id="staff-menu-title">전체 메뉴</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </header>
        <div className="staff-sheet-grid">
          {visibleItems.map((item) => (
            <button type="button" key={item.id} className={activeView === item.id ? "active" : ""} onClick={() => onSelect(item.id)}>
              <i>
                <HansalmaeIcon name={item.id === "corrections" ? "calendar" : viewIcon[item.id]} size={20} />
              </i>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <footer className="staff-sheet-account">
          <button type="button" className="staff-sheet-profile" onClick={() => onSelect("my-account")}>
            <i>{displayName.slice(0, 1)}</i>
            <span>
              <b>{displayName}</b>
              <small>{roleLabels[role]} 계정</small>
            </span>
            <em>내 계정 ›</em>
          </button>
          <button type="button" className="staff-sheet-signout" onClick={onSignOut}>
            <span><HansalmaeIcon name="logout" size={16} /></span>
            <b>로그아웃</b>
          </button>
        </footer>
      </section>
    </div>
  );
}

function Dashboard({ supabase, profile, activeStudentCount, studentsLoading, onNavigate, familyStudentId = null, onFamilyStudentChange = () => undefined }: { supabase: NonNullable<ReturnType<typeof createSupabaseBrowserClient>>; profile: Profile; activeStudentCount: number; studentsLoading: boolean; onNavigate: (view: View) => void; familyStudentId?: string | null; onFamilyStudentChange?: (studentId:string|null)=>void }) {
  const [live, setLive] = useState<LiveDashboard | null>(null);
  const [assignmentCount, setAssignmentCount] = useState<AssignmentCount | null>(null);
  const [consultationCount, setConsultationCount] = useState<ConsultationCount | null>(null);
  const [pauseReturns, setPauseReturns] = useState<PauseReturnAlerts | null>(null);
  const [liveError, setLiveError] = useState(false);
  useEffect(() => {
    if (profile.role === "student" || profile.role === "guardian") return;
    let active = true;
    void Promise.all([supabase.rpc("staff_dashboard_live"), supabase.rpc("assignment_dashboard_count"), supabase.rpc("consultation_dashboard_count"), supabase.rpc("staff_pause_return_alerts", { p_days: 7 })]).then(([dashboard, assignments, consultations, pauseAlerts]) => {
      if (!active) return;
      if (dashboard.error || !dashboard.data) setLiveError(true);
      else setLive(dashboard.data as LiveDashboard);
      if (!assignments.error && assignments.data) setAssignmentCount(assignments.data as AssignmentCount);
      if (!consultations.error && consultations.data) setConsultationCount(consultations.data as ConsultationCount);
      if (!pauseAlerts.error && pauseAlerts.data) setPauseReturns(pauseAlerts.data as PauseReturnAlerts);
    });
    return () => {
      active = false;
    };
  }, [profile.role, supabase]);
  if (profile.role === "student" || profile.role === "guardian") {
    return <FamilyLiveDashboard key={`${profile.id}:${familyStudentId??"default"}`} supabase={supabase} profile={profile} onNavigate={onNavigate} studentId={familyStudentId} onStudentChange={onFamilyStudentChange} />;
  }
  const attendance = live?.attendance;
  const nextClass = live?.todayClasses.find(
    (item) =>
      item.time.slice(0, 5) >=
      new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Seoul",
      }),
  );
  const attendanceMissing = Math.max(0, (live?.todayClasses.reduce((sum, item) => sum + item.enrolled, 0) ?? 0) - (attendance?.checked ?? 0));
  const urgentTotal = (assignmentCount?.total ?? 0) + (consultationCount?.overdue ?? 0) + (attendance?.makeup ?? 0);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">역할 · {roleLabels[profile.role]}</p>
          <h1>안녕하세요, {accountDisplayName(profile)}님</h1>
          <p>오늘 학원 운영 현황을 한눈에 확인하세요.</p>
        </div>
      </div>
      <section className="stats-grid">
        <Stat label="오늘 수업" value={live ? String(live.todayClasses.length) : "…"} unit="개" detail={nextClass ? `다음 수업 ${nextClass.time.slice(0, 5)}` : live ? "오늘 남은 수업 없음" : "Supabase 확인 중"} icon="▦" tone="blue" />
        <Stat label="출결 미입력" value={live ? String(attendanceMissing) : "…"} unit="명" detail={attendance?.checked ? `입력 완료 ${attendance.checked}명` : "아직 기록된 출결 없음"} icon="✓" tone="green" />
        <Stat label="확인할 과제" value={assignmentCount ? String(assignmentCount.total) : "…"} unit="건" detail={assignmentCount ? `미제출 ${assignmentCount.unsubmitted} · 첨삭 대기 ${assignmentCount.reviewPending}` : "과제 현황 확인 중"} icon="✎" tone="wine" />
        <Stat label="상담 필요" value={consultationCount ? String(consultationCount.overdue) : "…"} unit="명" detail={consultationCount ? `30일 경과 · 예정 ${consultationCount.upcoming}건` : "상담 현황 확인 중"} icon="☏" tone="amber" />
      </section>
      {profile.role === "admin" && <ConsultationClassSearch supabase={supabase} />}
      {pauseReturns && pauseReturns.overdue + pauseReturns.upcoming > 0 && (
        <button className={`pause-return-banner${pauseReturns.overdue ? " overdue" : ""}`} onClick={() => onNavigate("students")}>
          <span>↗</span>
          <div>
            <b>{pauseReturns.overdue ? `복귀 예정일이 지난 휴원생 ${pauseReturns.overdue}명` : `7일 이내 복귀 예정 휴원생 ${pauseReturns.upcoming}명`}</b>
            <small>
              {pauseReturns.students
                .slice(0, 4)
                .map((item) => `${item.name} ${formatShortDate(item.expectedOn)}`)
                .join(" · ")}
            </small>
          </div>
          <i>학생 현황에서 확인 ›</i>
        </button>
      )}
      <div className="dashboard-grid dashboard-focus-grid">
        <section className="panel today-panel">
          <PanelHeader title="오늘 수업" action="전체 시간표" onClick={() => onNavigate("schedule")} />
          <div className="class-list">
            {live?.todayClasses.map((item) => (
              <div className="class-row" key={item.id}>
                <time>{item.time.slice(0, 5)}</time>
                <span className="class-bar" style={{ background: item.color }} />
                <div className="class-info">
                  <b>{item.name}</b>
                  <span>
                    {item.teachers}
                    {item.room ? ` · ${item.room}` : ""}
                  </span>
                </div>
                <div className="attendance-pill">
                  <span>출석</span>
                  <b>
                    {item.present}/{item.enrolled}
                  </b>
                </div>
                <button aria-label={`${item.name} 상세`} onClick={() => onNavigate("attendance")}>
                  ›
                </button>
              </div>
            ))}
            {live && live.todayClasses.length === 0 && <p className="dashboard-empty">오늘 등록된 수업이 없습니다.</p>}
            {!live && <p className={`dashboard-empty${liveError ? " error" : ""}`}>{liveError ? "오늘 일정을 불러오지 못했습니다." : "오늘 일정을 불러오는 중이에요…"}</p>}
          </div>
        </section>
        <section className="panel attention-panel action-panel">
          <PanelHeader title="오늘 해야 할 일" />
          <p className="action-summary">
            지금 처리할 항목 <b>{urgentTotal}건</b>
          </p>
          <div className="notice-list">
            {notices.map((notice) => {
              const text = notice.label === "과제" && assignmentCount ? `미제출 ${assignmentCount.unsubmitted}건 · 첨삭 대기 ${assignmentCount.reviewPending}건` : notice.label === "상담" && consultationCount ? `30일 이상 미상담 ${consultationCount.overdue}명 · 예정 ${consultationCount.upcoming}건` : notice.label === "보강" && attendance ? `보강이 필요한 결석 기록 ${attendance.makeup}건` : notice.text;
              const count = notice.label === "과제" && assignmentCount ? assignmentCount.total : notice.label === "상담" && consultationCount ? consultationCount.overdue : notice.label === "보강" && attendance ? attendance.makeup : notice.count;
              return (
                <button key={notice.label} onClick={() => onNavigate(notice.label === "상담" ? "consultations" : notice.label === "과제" ? "assignments" : "makeups")}>
                  <span className={`notice-icon ${notice.tone}`}>{notice.label === "상담" ? "☏" : notice.label === "과제" ? "✎" : "↻"}</span>
                  <span>
                    <b>{text}</b>
                    <small>{notice.label} 관리에서 바로 처리</small>
                  </span>
                  <strong>{count}</strong>
                  <i>›</i>
                </button>
              );
            })}
          </div>
        </section>
      </div>
      <section className="teacher-schedule-shortcuts compact" aria-label="운영 시간표 바로가기">
        <button onClick={() => onNavigate("schedule")}>
          <span>▦</span>
          <b>전과목 시간표</b>
          <small>정규·보강·추가수업</small>
        </button>
        <button onClick={() => onNavigate("corrections")}>
          <span>✎</span>
          <b>첨삭 시간표</b>
          <small>첨삭 배정 확인</small>
        </button>
        <button onClick={() => onNavigate("transport")}>
          <span>◇</span>
          <b>차량 운행표</b>
          <small>탑승·하차 확인</small>
        </button>
        <button onClick={() => onNavigate("students")}>
          <span className="student-shortcut-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6.5-.5a2.5 2.5 0 1 0 0-5M3.5 19c.4-3.2 2.2-5 5.5-5s5.1 1.8 5.5 5M15 14c3.1.1 4.8 1.7 5.2 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <b>학생 현황</b>
          <small>재원 {studentsLoading ? "…" : activeStudentCount}명</small>
        </button>
      </section>
    </>
  );
}

function Students({ rows, allRows, total, statusFilter, onStatusFilter, loading, error, query, setQuery, onRegister, onOpen }: { rows: StudentRow[]; allRows: StudentRow[]; total: number; statusFilter: StudentStatusFilter; onStatusFilter: (value: StudentStatusFilter) => void; loading: boolean; error: string; query: string; setQuery: (value: string) => void; onRegister: () => void; onOpen: (student: StudentRow) => void }) {
  const [subject, setSubject] = useState("all");
  const [classId, setClassId] = useState("all");
  const [grade, setGrade] = useState("all");
  const [school, setSchool] = useState("all");
  const [sort, setSort] = useState<"name" | "school" | "grade" | "attendance">("name");
  useEffect(() => {
    if (statusFilter !== "active") setClassId((current) => current === "unassigned" ? "all" : current);
  }, [statusFilter]);
  const activeEnrollments = (student: StudentRow) => student.enrollments.filter((item) => item.status === "active" && item.classes);
  const subjects = useMemo(() => Array.from(new Set(allRows.flatMap(getStudentSubjects))).sort((a, b) => a.localeCompare(b, "ko")), [allRows]);
  const classes = useMemo(
    () =>
      Array.from(
        new Map(
          allRows
            .flatMap((student) => activeEnrollments(student))
            .filter((item) => subject === "all" || item.classes?.subject === subject)
            .map((item) => [
              item.class_id,
              {
                id: item.class_id,
                name: item.classes?.name ?? "이름 없는 클래스",
                subject: item.classes?.subject ?? "",
              },
            ]),
        ).values(),
      ).sort((a, b) => a.name.localeCompare(b.name, "ko")),
    [allRows, subject],
  );
  const grades = useMemo(() => Array.from(new Set(allRows.map((student) => student.grade).filter((value): value is string => Boolean(value)))).sort((a, b) => a.localeCompare(b, "ko")), [allRows]);
  const schools = useMemo(() => Array.from(new Set(allRows.map((student) => student.school).filter((value): value is string => Boolean(value)))).sort((a, b) => a.localeCompare(b, "ko")), [allRows]);
  const visible = useMemo(
    () =>
      rows
        .filter((student) => {
          const enrollments = activeEnrollments(student);
          const matchesClass = classId === "all" || (classId === "unassigned" ? isActiveStudent(student) && enrollments.length === 0 : enrollments.some((item) => item.class_id === classId));
          return (subject === "all" || enrollments.some((item) => item.classes?.subject === subject)) && matchesClass && (grade === "all" || student.grade === grade) && (school === "all" || student.school === school);
        })
        .sort((a, b) => (sort === "attendance" ? (b.attendanceRate ?? -1) - (a.attendanceRate ?? -1) || a.name.localeCompare(b.name, "ko") : sort === "school" ? (a.school ?? "").localeCompare(b.school ?? "", "ko") || a.name.localeCompare(b.name, "ko") : sort === "grade" ? (a.grade ?? "").localeCompare(b.grade ?? "", "ko") || a.name.localeCompare(b.name, "ko") : a.name.localeCompare(b.name, "ko"))),
    [rows, subject, classId, grade, school, sort],
  );
  const selectedClass = classes.find((item) => item.id === classId);
  const hasFilters = statusFilter !== "all" || subject !== "all" || classId !== "all" || grade !== "all" || school !== "all";
  const reset = () => {
    onStatusFilter("all");
    setSubject("all");
    setClassId("all");
    setGrade("all");
    setSchool("all");
  };
  return (
    <>
      <div className="page-heading compact">
        <div>
          <p className="eyebrow">학생 통합 관리</p>
          <h1>학생</h1>
          <p>학생을 누르면 개인 수업 시간표와 통합 기록을 확인할 수 있습니다.</p>
        </div>
        <button className="primary" onClick={onRegister}>
          ＋ 학생 등록
        </button>
      </div>
      <section className="panel table-panel">
        <div className="table-tools student-list-tools">
          <div className="search-wrap inner">
            <span>⌕</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이름·학교·과목·전화번호 검색" aria-label="학생 목록 검색" />
          </div>
          <div className="student-list-filters">
            <label>
              <span>과목</span>
              <select
                value={subject}
                onChange={(event) => {
                  setSubject(event.target.value);
                  setClassId("all");
                }}
              >
                <option value="all">전체 과목</option>
                {subjects.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              <span>클래스</span>
              <select value={classId} onChange={(event) => {const value=event.target.value;setClassId(value);if(value==="unassigned"){setSubject("all");onStatusFilter("active");}}}>
                <option value="all">전체 클래스</option>
                <option value="unassigned">미배정</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>학년</span>
              <select value={grade} onChange={(event) => setGrade(event.target.value)}>
                <option value="all">전체 학년</option>
                {grades.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              <span>학교</span>
              <select value={school} onChange={(event) => setSchool(event.target.value)}>
                <option value="all">전체 학교</option>
                {schools.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              <span>재원 상태</span>
              <select value={statusFilter} onChange={(event) => onStatusFilter(event.target.value as StudentStatusFilter)}>
                <option value="all">전체 상태</option>
                <option value="active">재원생</option>
                <option value="paused">휴원생</option>
                <option value="completed">퇴원생</option>
              </select>
            </label>
            <label>
              <span>정렬</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
                <option value="name">이름순</option>
                <option value="school">학교순</option>
                <option value="grade">학년순</option>
                <option value="attendance">출석률 높은 순</option>
              </select>
            </label>
          </div>
        </div>
        {hasFilters ? (
          <div className="student-filter-chips">
            {statusFilter !== "all" && <button onClick={() => onStatusFilter("all")}>{studentStatusLabel(statusFilter)} ×</button>}
            {subject !== "all" && (
              <button
                onClick={() => {
                  setSubject("all");
                  setClassId("all");
                }}
              >
                {subject} ×
              </button>
            )}
            {classId !== "all" && <button onClick={() => setClassId("all")}>{classId === "unassigned" ? "미배정" : selectedClass?.name ?? "선택 클래스"} ×</button>}
            {grade !== "all" && <button onClick={() => setGrade("all")}>{grade} ×</button>}
            {school !== "all" && <button onClick={() => setSchool("all")}>{school} ×</button>}
            <button className="reset" onClick={reset}>
              전체 초기화
            </button>
          </div>
        ) : null}
        <div className={rosterPrintStyles.listToolbar}>
          <strong>검색 결과 {visible.length}명 <small>/ 전체 {total}명</small></strong>
          <ContactExportButton rows={visible} allRows={allRows} disabled={loading || Boolean(error)} />
          <StudentRosterPrintButton rows={visible} disabled={loading || Boolean(error)} scope={{
            summary: [statusFilter === "all" ? "전체 상태" : studentStatusLabel(statusFilter), subject !== "all" ? subject : "", classId === "unassigned" ? "미배정" : selectedClass?.name ?? "", grade !== "all" ? grade : "", school !== "all" ? school : "", query.trim() ? "검색 적용" : ""].filter(Boolean).join(" · "),
            classId: classId !== "all" && classId !== "unassigned" ? classId : undefined,
            subject: subject !== "all" ? subject : undefined,
          }}/>
        </div>
        <div className="student-table">
          <div className="table-head">
            <span>학생</span>
            <span>학교·학년</span>
            <span>수강 과목</span>
            <span>최근 30일 출석률</span>
            <span>상태</span>
          </div>
          {loading ? (
            <StudentTableMessage>학생 데이터를 불러오는 중이에요…</StudentTableMessage>
          ) : error ? (
            <StudentTableMessage error>{error}</StudentTableMessage>
          ) : visible.length === 0 ? (
            <StudentTableMessage>{query || statusFilter !== "all" || hasFilters ? "선택한 조건의 학생이 없습니다." : "아직 등록된 학생이 없습니다."}</StudentTableMessage>
          ) : (
            visible.map((student) => {
              const studentSubjects = getStudentSubjects(student);
              const normalizedStatus = normalizeStudentStatus(student.status);
              const hasAttendance = student.attendanceRate !== null && student.attendanceRate !== undefined;
              return (
                <button className="table-row" key={student.id} onClick={() => onOpen(student)}>
                  <span className="student-name">
                    <i>{student.name.slice(0, 1)}</i>
                    <b>{student.name}</b>
                  </span>
                  <span>{[student.school, student.grade].filter(Boolean).join(" · ") || "-"}</span>
                  <span className="subject-tags">{studentSubjects.length ? studentSubjects.map((value) => <em key={value}>{value}</em>) : <em>미배정</em>}</span>
                  <strong className={hasAttendance ? "attendance-rate" : "attendance-rate empty"}>{hasAttendance ? `${student.attendanceRate}%` : "–"}</strong>
                  <span>
                    <i className={`status ${normalizedStatus === "active" ? "active" : normalizedStatus === "paused" ? "warning" : "completed"}`}>{studentStatusLabel(student.status)}</i>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}

function StudentRegistrationModal({ classes, schools, onAddSchool, onRenameSchool, onDeleteSchool, onReorderSchools, onClose, onSubmit }: { classes: AcademyClass[]; schools: SchoolOption[]; onAddSchool: (name: string) => Promise<string>; onRenameSchool: (id: string, name: string) => Promise<void>; onDeleteSchool: (id: string) => Promise<void>; onReorderSchools: (schools: SchoolOption[]) => Promise<void>; onClose: () => void; onSubmit: (values: StudentFormValues) => Promise<void> }) {
  const [values, setValues] = useState<StudentFormValues>({
    name: "",
    school: "",
    grade: "",
    phone: "",
    guardianName: "",
    guardianPhone: "",
    residence: "",
    pickupLocation: "",
    dropoffLocation: "",
    status: "active",
    internalNote: "",
    classIds: [],
  });
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [schoolManagerOpen, setSchoolManagerOpen] = useState(false);
  const [schoolAddOpen, setSchoolAddOpen] = useState(false);
  const subjects = useMemo(() => Array.from(new Set(classes.map((item) => item.subject))).sort((a, b) => a.localeCompare(b, "ko")), [classes]);
  const studentGrade = gradeCode(values.grade);
  const visibleClasses = useMemo(() => classes.filter((item) => selectedSubjects.includes(item.subject) && classMatchesGrade(item, studentGrade)), [classes, selectedSubjects, studentGrade]);
  const update = (field: Exclude<keyof StudentFormValues, "classIds">, value: string) =>
    setValues((current) =>
      field === "grade"
        ? {
            ...current,
            grade: value,
            classIds: current.classIds.filter((id) => {
              const item = classes.find((room) => room.id === id);
              return item ? classMatchesGrade(item, gradeCode(value)) : false;
            }),
          }
        : { ...current, [field]: value },
    );
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(values);
    } catch (next) {
      const message = next instanceof Error ? next.message : "";
      setError(message.includes("이미 등록되어 있습니다") ? message : "학생을 등록하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.");
      setSubmitting(false);
    }
  };
  const toggleClass = (id: string) =>
    setValues((current) => ({
      ...current,
      classIds: current.classIds.includes(id) ? current.classIds.filter((item) => item !== id) : [...current.classIds, id],
    }));
  const toggleSubject = (subject: string) => {
    const removing = selectedSubjects.includes(subject);
    setSelectedSubjects((current) => (removing ? current.filter((item) => item !== subject) : [...current, subject]));
    if (removing)
      setValues((current) => ({
        ...current,
        classIds: current.classIds.filter((id) => classes.find((item) => item.id === id)?.subject !== subject),
      }));
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="student-modal" role="dialog" aria-modal="true" aria-labelledby="student-registration-title">
        <header>
          <div>
            <p className="eyebrow">SUPABASE 학생 관리</p>
            <h2 id="student-registration-title">학생 등록</h2>
            <span>수강 과목을 먼저 고른 뒤 학생 학년에 맞는 클래스를 선택하세요.</span>
          </div>
          <button type="button" aria-label="닫기" onClick={onClose}>
            ×
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>
              학생 이름 <b>*</b>
              <input autoFocus required value={values.name} onChange={(event) => update("name", event.target.value)} placeholder="예: 김민준" />
            </label>
            <label>
              학교
              <div className="school-select-row">
                <select value={values.school} onChange={(event) => update("school", event.target.value)}>
                  <option value="">학교 선택</option>
                  {schools.map((school) => (
                    <option value={school.name} key={school.id}>
                      {school.name}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => setSchoolAddOpen(true)}>
                  ＋ 학교 추가
                </button>
                <button type="button" onClick={() => setSchoolManagerOpen(true)}>
                  학교 관리
                </button>
              </div>
            </label>
            <label>
              학년
              <select value={values.grade} onChange={(event) => update("grade", event.target.value)}>
                <option value="">학년 선택</option>
                {studentGrades.map((grade) => (
                  <option value={grade} key={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </label>
            <label>
              학생 연락처
              <input type="tel" inputMode="numeric" maxLength={13} value={values.phone} onChange={(event) => update("phone", formatPhoneNumber(event.target.value))} placeholder="숫자만 입력" />
            </label>
            <label>
              학부모 성함
              <input value={values.guardianName} onChange={(event) => update("guardianName", event.target.value)} placeholder="예: 김보호" />
            </label>
            <label>
              학부모 연락처
              <input type="tel" inputMode="numeric" maxLength={13} value={values.guardianPhone} onChange={(event) => update("guardianPhone", formatPhoneNumber(event.target.value))} placeholder="숫자만 입력" />
            </label>
            <label>
              재원 상태
              <select value={values.status} onChange={(event) => update("status", event.target.value)}>
                <option value="active">재원</option>
                <option value="paused">휴원</option>
                <option value="completed">퇴원</option>
              </select>
            </label>
            <fieldset className="registration-subject-picker full">
              <legend>
                <b>1</b> 수강 과목 <small>여러 개 선택 가능</small>
              </legend>
              <div>
                {subjects.map((subject) => (
                  <button type="button" role="checkbox" aria-checked={selectedSubjects.includes(subject)} className={selectedSubjects.includes(subject) ? "selected" : ""} key={subject} onClick={() => toggleSubject(subject)}>
                    <span>{subject}</span>
                    <small>{classes.filter((item) => item.subject === subject).length}개 클래스</small>
                  </button>
                ))}
                {!subjects.length && <p>등록된 과목과 클래스가 없습니다. 클래스 관리에서 먼저 만들어 주세요.</p>}
              </div>
            </fieldset>
            <fieldset className="registration-class-picker full">
              <legend>
                <b>2</b> 학년에 맞는 클래스 <small>{values.grade ? `${values.grade} 기준` : "학년을 선택해 주세요"}</small>
              </legend>
              <div>
                {visibleClasses.map((item) => (
                  <button type="button" role="checkbox" aria-checked={values.classIds.includes(item.id)} className={values.classIds.includes(item.id) ? "selected" : ""} key={item.id} onClick={() => toggleClass(item.id)}>
                    <i style={{ background: item.color }} />
                    <span>
                      <b>{item.name}</b>
                      <em>
                        {item.subject}
                        {gradeCode(item.name) ? ` · ${gradeCode(item.name)}` : " · 공통"}
                      </em>
                    </span>
                  </button>
                ))}
                {selectedSubjects.length === 0 && <p>먼저 위에서 수강 과목을 선택해 주세요.</p>}
                {selectedSubjects.length > 0 && !visibleClasses.length && <p>{values.grade ? `${values.grade}에 맞는 운영 중 클래스가 없습니다. 클래스 이름에 학년을 확인해 주세요.` : "학년을 선택하면 맞는 클래스만 표시됩니다."}</p>}
              </div>
            </fieldset>
            <label className="full">
              내부 메모
              <textarea value={values.internalNote} onChange={(event) => update("internalNote", event.target.value)} placeholder="관리자와 교사만 확인할 메모" rows={3} />
            </label>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <button type="button" className="secondary-button" onClick={onClose}>
              취소
            </button>
            <button className="primary" disabled={submitting}>
              {submitting ? "저장 중…" : "학생 등록"}
            </button>
          </footer>
        </form>
        {schoolAddOpen && (
          <SchoolAddModal
            onAdd={onAddSchool}
            onAdded={(name) => {
              update("school", name);
              setSchoolAddOpen(false);
            }}
            onClose={() => setSchoolAddOpen(false)}
          />
        )}{" "}
        {schoolManagerOpen && <SchoolManager schools={schools} onRename={onRenameSchool} onDelete={onDeleteSchool} onReorder={onReorderSchools} onClose={() => setSchoolManagerOpen(false)} />}
      </section>
    </div>
  );
}

function SchoolAddModal({ onAdd, onAdded, onClose }: { onAdd: (name: string) => Promise<string>; onAdded: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = name.trim();
    if (!next) {
      setError("학교 이름을 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      onAdded(await onAdd(next));
    } catch (nextError) {
      setError(`학교를 추가하지 못했습니다. ${nextError instanceof Error ? nextError.message : "다시 시도해 주세요."}`);
      setSaving(false);
    }
  };
  return (
    <div
      className="modal-backdrop nested"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="student-modal school-add-modal" role="dialog" aria-modal="true" aria-labelledby="school-add-title">
        <header>
          <div>
            <p className="eyebrow">학교 목록</p>
            <h2 id="school-add-title">새 학교 추가</h2>
            <span>학생 등록에서 선택할 학교 이름을 입력해 주세요.</span>
          </div>
          <button type="button" aria-label="닫기" onClick={onClose}>
            ×
          </button>
        </header>
        <form onSubmit={submit}>
          <label>
            학교 이름
            <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="예: 배곧중학교" />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <button type="button" className="secondary-button" onClick={onClose}>
              취소
            </button>
            <button className="primary" disabled={saving || !name.trim()}>
              {saving ? "추가 중…" : "학교 추가"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function SchoolManager({ schools, onRename, onDelete, onReorder, onClose }: { schools: SchoolOption[]; onRename: (id: string, name: string) => Promise<void>; onDelete: (id: string) => Promise<void>; onReorder: (schools: SchoolOption[]) => Promise<void>; onClose: () => void }) {
  const [items, setItems] = useState(schools);
  const [names, setNames] = useState<Record<string, string>>(() => Object.fromEntries(schools.map((school) => [school.id, school.name])));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [renamingId, setRenamingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SchoolOption | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  useEffect(() => {
    setItems(schools);
    setNames(Object.fromEntries(schools.map((school) => [school.id, school.name])));
  }, [schools]);
  const sortable = useSortableOrder((activeId, overId) => setItems((current) => reorderById(current, activeId, overId)));
  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await onReorder(items);
      onClose();
    } catch (next) {
      setError(next instanceof Error ? next.message : "학교 순서를 저장하지 못했습니다.");
      setSaving(false);
    }
  };
  const remove = async (item: SchoolOption) => {
    setDeleting(true);
    setDeleteError("");
    try {
      await onDelete(item.id);
      setItems((current) => current.filter((school) => school.id !== item.id));
      setDeleteTarget(null);
    } catch (next) {
      setDeleteError(next instanceof Error ? next.message : "학교를 삭제하지 못했습니다.");
    }
    setDeleting(false);
  };
  const rename = async (item: SchoolOption) => {
    const nextName = names[item.id]?.trim() ?? "";
    if (!nextName) {
      setError("학교 이름을 입력해 주세요.");
      return;
    }
    setRenamingId(item.id);
    setError("");
    try {
      await onRename(item.id, nextName);
      setItems((current) => current.map((school) => school.id === item.id ? { ...school, name: nextName } : school));
    } catch (next) {
      setError(next instanceof Error ? next.message : "학교 이름을 수정하지 못했습니다.");
    }
    setRenamingId("");
  };
  return (
    <div className="modal-backdrop nested">
      <section className="student-modal school-manager" role="dialog" aria-modal="true">
        <header>
          <div>
            <p className="eyebrow">개인별 학교 목록</p>
            <h2>학교 관리</h2>
            <span>끌어서 순서를 바꾸세요. 모바일에서는 손잡이를 길게 누른 뒤 이동합니다.</span>
          </div>
          <button type="button" aria-label="닫기" onClick={onClose}>
            ×
          </button>
        </header>
        <div className="sortable-settings-list">
          {items.map((item) => (
            <article key={item.id} {...sortable.itemProps(item.id)} className={sortable.draggingId === item.id ? "dragging" : ""}>
              <button type="button" data-drag-handle aria-label={`${item.name} 순서 이동`}>
                ☷
              </button>
              <input aria-label={item.name + " 학교 이름"} maxLength={40} value={names[item.id] ?? item.name} disabled={renamingId === item.id} onChange={(event) => setNames((current) => ({ ...current, [item.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void rename(item); } }} />
              <span>
                {(names[item.id]?.trim() ?? "") !== item.name && <button type="button" disabled={Boolean(renamingId) || !names[item.id]?.trim()} onClick={() => void rename(item)}>{renamingId === item.id ? "저장 중…" : "이름 저장"}</button>}
                <button type="button" className="danger" disabled={deleting || Boolean(renamingId)} onClick={() => { setDeleteError(""); setDeleteTarget(item); }}>
                  삭제
                </button>
              </span>
            </article>
          ))}
        </div>
        {error && <p className="form-error">{error}</p>}
        <footer>
          <button type="button" className="secondary-button" onClick={onClose}>
            취소
          </button>
          <button type="button" className="primary" disabled={saving} onClick={() => void save()}>
            {saving ? "저장 중…" : "내 순서 저장"}
          </button>
        </footer>
      </section>
      {deleteTarget && <div className={confirmStyles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeleteTarget(null); }}><section className={`${confirmStyles.dialog} ${confirmStyles.danger}`} role="alertdialog" aria-modal="true" aria-labelledby="school-delete-confirm-title"><button type="button" className={confirmStyles.close} aria-label="학교 삭제 확인창 닫기" disabled={deleting} onClick={() => setDeleteTarget(null)}>×</button><div className={confirmStyles.icon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 7h14M9 7V4.5h6V7m-8 0 1 13h8l1-13M10 10.5v6M14 10.5v6"/></svg></div><p className={confirmStyles.eyebrow}>학교 목록 삭제</p><h3 id="school-delete-confirm-title">{deleteTarget.name}을 삭제할까요?</h3><p className={confirmStyles.copy}>학생 등록과 검색에 사용하는 학교 목록에서 제외합니다.</p><div className={confirmStyles.stats}><span><small>대상</small><b>{deleteTarget.name}</b></span><span><small>처리</small><b>목록 제외</b></span><span><small>학생 기록</small><b>변경 없음</b></span></div><div className={confirmStyles.notice}><i aria-hidden="true">i</i><span>{deleteError || "이 학교를 사용 중인 학생이 있으면 삭제되지 않습니다."}</span></div><footer><button type="button" className={confirmStyles.cancel} disabled={deleting} onClick={() => setDeleteTarget(null)}>돌아가기</button><button type="button" className={confirmStyles.primary} disabled={deleting} onClick={() => void remove(deleteTarget)}>{deleting ? "확인 중…" : "학교 삭제"}</button></footer></section></div>}
    </div>
  );
}

const studentGrades = ["초1", "초2", "초3", "초4", "초5", "초6", "중1", "중2", "중3", "고1", "고2", "고3", "재수", "검정고시"];
function gradeCode(value: string) {
  return value.replace(/\s/g, "").match(/(?:초6|중[1-3]|고[1-3]|재수|검정고시)/)?.[0] ?? "";
}
function classMatchesGrade(item: AcademyClass, studentGrade: string) {
  const roomGrade = gradeCode(item.name);
  return !studentGrade || !roomGrade || roomGrade === studentGrade;
}

function ClassRegistrationModal({ subjects, onClose, onSubmit }: { subjects: SubjectOption[]; onClose: () => void; onSubmit: (values: ClassFormValues) => Promise<void> }) {
  const [values, setValues] = useState<ClassFormValues>(() => {
    const first = subjects[0];
    return {
      name: "",
      subject: first?.name ?? "",
      subjectId: first?.id ?? "",
      room: "",
      color: "#922D61",
    };
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(values);
    } catch {
      setError("클래스를 등록하지 못했습니다. 다시 시도해 주세요.");
      setSubmitting(false);
    }
  };
  return (
    <ModalShell eyebrow="SUPABASE 수업 관리" title="클래스 등록" description="기본 과목 또는 담당 선생님이 만든 하위과목을 선택합니다." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            클래스 이름 <b>*</b>
            <input autoFocus required value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="예: 고3 미적분 A" />
          </label>
          <label>
            과목 <b>*</b>
            <select
              required
              value={values.subjectId}
              onChange={(event) => {
                const selected = subjects.find((item) => item.id === event.target.value);
                setValues({
                  ...values,
                  subjectId: event.target.value,
                  subject: selected?.name ?? "",
                });
              }}
            >
              {(["국어", "영어", "수학"] as const).map((main) => (
                <optgroup label={main} key={main}>
                  {subjects
                    .filter((item) => item.main_subject === main)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            강의실
            <input value={values.room} onChange={(event) => setValues({ ...values, room: event.target.value })} placeholder="예: A 강의실" />
          </label>
          <label>
            표시 색상
            <input type="color" value={values.color} onChange={(event) => setValues({ ...values, color: event.target.value })} />
          </label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <ModalActions onClose={onClose} submitting={submitting} submitLabel="클래스 등록" disabled={!values.subjectId} />
      </form>
    </ModalShell>
  );
}

type StudentScheduleChoice = {
  scheduleId: string;
  classId: string;
  className: string;
  subject: string;
  color: string;
  weekday: number;
  startTime: string;
  endTime: string;
  assigned: boolean;
};
function EnrollmentModal({ supabase, student, classes, subjects, onClose, onSubmit }: { supabase: SupabaseClient; student: StudentRow; classes: AcademyClass[]; subjects: SubjectOption[]; onClose: () => void; onSubmit: (classIds: string[], scheduleIds: string[], base: unknown) => Promise<void> }) {
  const assigned = new Set(student.enrollments.filter((item) => item.status === "active").map((item) => item.class_id));
  const [classIds, setClassIds] = useState([...assigned]);
  const [assignmentBase, setAssignmentBase] = useState<unknown>(null);
  const weekdayDraft = useRef(new Map<string, boolean>());
  useEffect(() => {
    let active=true;
    void supabase.rpc("staff_student_assignment_plan", {p_student_id:student.id,p_class_ids:[]}).then(({data,error:failure})=>{
      if(!active)return;
      if(failure){setError(failure.message);return;}
      setAssignmentBase(data.base);
      setClassIds(data.base.classes);
    });
    return()=>{active=false;};
  },[supabase,student.id]);
  const [scheduleChoices, setScheduleChoices] = useState<StudentScheduleChoice[]>([]);
  const [scheduleIds, setScheduleIds] = useState<string[]>([]);
  const [step, setStep] = useState<"classes" | "schedules">("classes");
  const [subjectFilter, setSubjectFilter] = useState<MainSubjectFilter>("전체");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const loadSchedules = async () => {
    const { data, error: loadError } = await supabase.rpc("staff_student_assignment_plan", { p_student_id: student.id, p_class_ids: classIds });
    if (loadError) throw loadError;
    const rows = (data?.choices ?? []) as StudentScheduleChoice[];
    if(JSON.stringify(data?.base)!==JSON.stringify(assignmentBase))throw new Error("수강 배정이 변경됐습니다. 창을 닫고 다시 열어 최신 배정을 확인해 주세요.");
    setScheduleChoices(rows);
    for(const row of rows)if(!weekdayDraft.current.has(row.scheduleId))weekdayDraft.current.set(row.scheduleId,row.assigned);
    setScheduleIds(rows.filter(item=>weekdayDraft.current.get(item.scheduleId)).map(item=>item.scheduleId));
    setStep("schedules");
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      if (step === "classes") {
        await loadSchedules();
      } else {
        await onSubmit(classIds, scheduleIds, assignmentBase);
        onClose();
      }
    } catch (next) {
      setError(next instanceof Error ? next.message : "수강 정보를 저장하지 못했습니다.");
    } finally {
      setSubmitting(false);
    }
  };
  const toggle = (id: string) => setClassIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const toggleSchedule = (id: string) => {weekdayDraft.current.set(id,!weekdayDraft.current.get(id));setScheduleIds(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);};
  const subjectById = useMemo(() => new Map(subjects.map((item) => [item.id, item.main_subject])), [subjects]);
  const classMainSubject = (item: AcademyClass) => subjectById.get(item.subject_id ?? "") ?? (["국어", "영어", "수학"].includes(item.subject) ? item.subject : "");
  const subjectFilters: MainSubjectFilter[] = ["전체", "국어", "영어", "수학"];
  const visibleClasses = subjectFilter === "전체" ? classes : classes.filter((item) => classMainSubject(item) === subjectFilter);
  const subjectCount = (subject: MainSubjectFilter) => subject === "전체" ? classes.length : classes.filter((item) => classMainSubject(item) === subject).length;
  return (
    <ModalShell eyebrow="학생 수강 관리" title={`${student.name} · 과목과 반 수정`} description={step === "classes" ? "한 학생에게 여러 과목·세부 반을 동시에 배정합니다." : "실제로 참석하는 요일별 반을 선택하세요. 반마다 실제 참석하는 요일을 한 개 이상 선택한 뒤 함께 저장합니다."} onClose={() => { if (!submitting) onClose(); }}>
      <form inert={!assignmentBase || submitting} className={step === "schedules" ? "schedule-assignment-form" : undefined} onSubmit={submit}>
        {step === "classes" ? (
          classes.length ? (
            <>
              <nav className="class-subject-filter" aria-label="클래스 과목 필터">
                {subjectFilters.map((subject) => <button type="button" key={subject} className={subjectFilter === subject ? "active" : ""} aria-pressed={subjectFilter === subject} onClick={() => setSubjectFilter(subject)}><span>{subject}</span><em>{subjectCount(subject)}</em></button>)}
              </nav>
              <div className="class-choice-list">
              {visibleClasses.map((item) => (
                <label key={item.id} className={classIds.includes(item.id) ? "selected" : ""}>
                  <input type="checkbox" checked={classIds.includes(item.id)} onChange={() => toggle(item.id)} />
                  <i style={{ background: item.color }} />
                  <span>
                    <b>{item.name}</b>
                    <small>
                      {item.subject}
                      {item.room ? ` · ${item.room}` : ""}
                    </small>
                  </span>
                </label>
              ))}
              {!visibleClasses.length && <p className="modal-empty subject-filter-empty">{subjectFilter} 과목에 등록된 클래스가 없습니다.</p>}
              </div>
            </>
          ) : (
            <p className="modal-empty">등록된 클래스가 없습니다.</p>
          )
        ) : (
          <div className="student-schedule-choice-list" aria-label="실제 참석 요일 선택">
            {scheduleChoices.map((item) => (
              <button
                type="button"
                key={item.scheduleId}
                className={scheduleIds.includes(item.scheduleId) ? "selected" : ""}
                aria-pressed={scheduleIds.includes(item.scheduleId)}
                onClick={() => toggleSchedule(item.scheduleId)}
              >
                <i aria-hidden="true">{scheduleIds.includes(item.scheduleId) ? "✓" : ""}</i>
                <span>
                  <b>
                    {["월", "화", "수", "목", "금", "토", "일"][item.weekday - 1]} · {item.className}
                  </b>
                  <small>
                    {item.className.includes(item.subject) ? "" : `${item.subject} · `}
                    {item.startTime.slice(0, 5)}–{item.endTime.slice(0, 5)}
                  </small>
                </span>
              </button>
            ))}
            {!scheduleChoices.length && <p className="modal-empty">선택한 클래스에 등록된 수업 시간이 없습니다.</p>}
          </div>
        )}
        {error && <p className="form-error">{error}</p>}
        <footer>
          {step === "schedules" ? (
            <button type="button" className="secondary-button" disabled={submitting} onClick={() => setStep("classes")}>
              이전
            </button>
          ) : (
            <button type="button" className="secondary-button" onClick={onClose}>
              취소
            </button>
          )}
          <button className="primary" disabled={submitting}>
            {submitting ? "저장 중…" : step === "classes" ? "다음 · 요일 선택" : "반·요일 함께 저장"}
          </button>
        </footer>
      </form>
    </ModalShell>
  );
}

function ModalShell({ eyebrow, title, description, onClose, children }: { eyebrow: string; title: string; description: string; onClose: () => void; children: ReactNode }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="student-modal" role="dialog" aria-modal="true">
        <header>
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
            <span>{description}</span>
          </div>
          <button type="button" aria-label="닫기" onClick={onClose}>
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function ModalActions({ onClose, submitting, submitLabel, disabled = false }: { onClose: () => void; submitting: boolean; submitLabel: string; disabled?: boolean }) {
  return (
    <footer>
      <button type="button" className="secondary-button" onClick={onClose}>
        취소
      </button>
      <button className="primary" disabled={submitting || disabled}>
        {submitting ? "저장 중…" : submitLabel}
      </button>
    </footer>
  );
}

function StudentTableMessage({ children, error = false }: { children: string; error?: boolean }) {
  return <div className={`student-table-message${error ? " error" : ""}`}>{children}</div>;
}

function getStudentSubjects(student: StudentRow) {
  return [
    ...new Set(
      student.enrollments
        .filter((item) => item.status === "active")
        .map((item) => item.classes?.subject)
        .filter((subject): subject is string => Boolean(subject)),
    ),
  ];
}

function isActiveStudent(student: StudentRow) {
  return student.status === "active" || student.status === "재원";
}

function normalizeStudentStatus(status: string): Exclude<StudentStatusFilter, "all"> {
  return status === "active" || status === "재원" ? "active" : status === "paused" || status === "휴원" ? "paused" : "completed";
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function studentStatusLabel(status: string) {
  return ({ active: "재원", paused: "휴원", completed: "퇴원" } as Record<string, string>)[status] ?? status;
}

function Schedule({ classes, onRegister }: { classes: AcademyClass[]; onRegister: () => void }) {
  return (
    <>
      <div className="page-heading compact">
        <div>
          <p className="eyebrow">수업 운영</p>
          <h1>클래스</h1>
          <p>Supabase에 클래스를 등록하고 학생에게 수강 과목을 배정합니다.</p>
        </div>
        <button className="primary" onClick={onRegister}>
          ＋ 클래스 등록
        </button>
      </div>
      <section className="panel class-panel">
        <div className="panel-header">
          <h2>운영 클래스</h2>
          <span>전체 {classes.length}개</span>
        </div>
        {classes.length ? (
          <div className="academy-class-grid">
            {classes.map((item) => (
              <article key={item.id}>
                <i style={{ background: item.color }} />
                <div>
                  <b>{item.name}</b>
                  <span>
                    {item.subject}
                    {item.room ? ` · ${item.room}` : ""}
                  </span>
                </div>
                <em>운영 중</em>
              </article>
            ))}
          </div>
        ) : (
          <div className="modal-empty">아직 등록된 클래스가 없습니다. 위의 클래스 등록 버튼을 눌러 시작하세요.</div>
        )}
      </section>
    </>
  );
}

function SimplePanel({ title, description, items }: { title: string; description: string; items: string[] }) {
  return (
    <>
      <div className="page-heading compact">
        <div>
          <p className="eyebrow">한살매 관리</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <button className="primary">＋ 새 기록</button>
      </div>
      <section className="panel simple-panel">
        <h2>오늘 확인할 항목</h2>
        {items.map((item, index) => (
          <button key={item}>
            <span>{index + 1}</span>
            <b>{item}</b>
            <i>›</i>
          </button>
        ))}
      </section>
    </>
  );
}

function AuthBrand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`auth-brand-lockup${compact ? " compact" : ""}`}>
      <img src="/hansalmae-logo.png" alt="한살매 로고" />
      <p>
        <strong>학원 운영노트</strong>
        <span>WORKSPACE</span>
      </p>
    </div>
  );
}

function LoginScreen({ supabase, onSubmit, error }: { supabase: SupabaseClient; onSubmit: (email: string, password: string) => Promise<void>; error: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signup, setSignup] = useState(false);
  const [guardianRequest, setGuardianRequest] = useState(false);
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    const savedEmail = window.localStorage.getItem("hansalmae-saved-email");
    if (!savedEmail) return;
    setEmail(savedEmail);
    setRememberEmail(true);
  }, []);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim();
    if (rememberEmail) window.localStorage.setItem("hansalmae-saved-email", normalizedEmail);
    else window.localStorage.removeItem("hansalmae-saved-email");
    setSubmitting(true);
    await onSubmit(normalizedEmail, password);
    setSubmitting(false);
  };
  if (signup) return <InviteSignup supabase={supabase} onBack={() => setSignup(false)} />;
  if (guardianRequest) return <GuardianSelfSignup supabase={supabase} onBack={() => setGuardianRequest(false)} />;
  return (
    <main className="auth-shell">
      <section className="auth-card login-card">
        <AuthBrand />
        <p className="auth-copy">수업과 학습 기록을 한곳에서 확인하세요.</p>
        <form onSubmit={submit}>
          <label>
            이메일
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="name@example.com" />
          </label>
          <label>
            비밀번호
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required placeholder="비밀번호" />
          </label>
          <label className="remember-email">
            <input type="checkbox" checked={rememberEmail} onChange={(event) => setRememberEmail(event.target.checked)} />
            <span>아이디 저장</span>
          </label>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={submitting}>
            {submitting ? "로그인 중…" : "로그인"}
          </button>
        </form>
        <button type="button" className="auth-recovery-link" onClick={() => setRecovery(true)}>아이디 찾기 · 비밀번호 재발급 요청</button>
        <AppInstallPrompt />
        <div className="auth-divider">
          <span>처음 이용하시나요?</span>
        </div>
        <div className="auth-signup-options">
          <button className="auth-signup-link" onClick={() => setSignup(true)}>학원에서 받은 초대코드로 가입</button>
          <button className="auth-guardian-request-link" onClick={() => setGuardianRequest(true)}>초대코드가 없어요 · 자녀 연결 요청</button>
        </div>
        <small>학생은 학원에서 받은 학생 전용 초대코드로 가입해 주세요.</small>
      </section>
      {recovery && <AccountRecovery supabase={supabase} onClose={() => setRecovery(false)} />}
    </main>
  );
}

function InviteSignup({ supabase, onBack }: { supabase: SupabaseClient; onBack: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1),
    [code, setCode] = useState(""),
    [role, setRole] = useState(""),
    [targetName, setTargetName] = useState(""),
    [targetNames, setTargetNames] = useState<string[]>([]),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [displayName, setDisplayName] = useState(""),
    [phone, setPhone] = useState(""),
    [loading, setLoading] = useState(false),
    [message, setMessage] = useState("");
  const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("invite-signup", {
      body,
    });
    if (error) {
      let text = error.message;
      const context = (error as { context?: Response }).context;
      if (context)
        try {
          const json = (await context.clone().json()) as { error?: string };
          if (json.error) text = json.error;
        } catch {}
      throw new Error(text);
    }
    return data as Record<string, unknown>;
  };
  const check = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const data = await invoke({ action: "check", code });
      const nextRole = String(data.role),
        nextTargetName = String(data.targetName);
      setRole(nextRole);
      setTargetName(nextTargetName);
      setTargetNames(Array.isArray(data.targetNames) ? data.targetNames.map(String) : nextTargetName ? [nextTargetName] : []);
      setDisplayName(nextRole === "student" ? nextTargetName : "");
      setStep(2);
    } catch (next) {
      setMessage(next instanceof Error ? next.message : "초대코드를 확인해 주세요.");
    }
    setLoading(false);
  };
  const register = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!SIGNUP_EMAIL_PATTERN.test(normalizedEmail)) {
      setMessage("이메일을 아이디@도메인.com 형식으로 정확히 입력해 주세요.");
      return;
    }
    if (password !== confirm) {
      setMessage("비밀번호가 서로 일치하지 않습니다.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      await invoke({
        action: "register",
        code,
        email: normalizedEmail,
        password,
        displayName,
        phone,
      });
      setStep(3);
    } catch (next) {
      setMessage(next instanceof Error ? next.message : "회원가입을 완료하지 못했습니다.");
    }
    setLoading(false);
  };
  const normalized = code
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
  const steps = ["초대 확인", "정보 입력", "가입 완료"];
  return (
    <main className="auth-shell">
      <section className="auth-card signup-card">
        <button
          className="signup-back"
          aria-label={step === 1 ? "로그인으로 돌아가기" : "초대코드 입력으로 돌아가기"}
          onClick={
            step === 1
              ? onBack
              : () => {
                  setStep(1);
                  setMessage("");
                }
          }
        >
          ‹
        </button>
        <AuthBrand compact />
        <header className="signup-heading">
          <p className="signup-eyebrow">초대 회원가입</p>
          <h1>{step === 3 ? "가입이 완료됐어요" : "내 계정 만들기"}</h1>
        </header>
        <ol className="signup-progress" aria-label="회원가입 진행 단계">
          {steps.map((label, index) => {
            const order = index + 1;
            return (
              <li key={label} className={`${step === order ? "current " : ""}${step >= order ? "active" : ""}`}>
                <i>{step > order ? "✓" : order}</i>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
        {step === 1 && (
          <div className="signup-step-content">
            <p className="auth-copy">학원에서 받은 8자리 초대코드를 입력해 주세요.</p>
            <form onSubmit={check}>
              <label>
                초대코드
                <input className="invite-code-input" value={normalized.length > 4 ? `${normalized.slice(0, 4)}-${normalized.slice(4)}` : normalized} onChange={(event) => setCode(event.target.value)} autoCapitalize="characters" autoComplete="one-time-code" placeholder="ABCD-EFGH" required />
              </label>
              {message && <p className="auth-error">{message}</p>}
              <button className="primary" disabled={loading || normalized.length !== 8}>
                {loading ? "확인 중…" : "초대코드 확인"}
              </button>
            </form>
          </div>
        )}
        {step === 2 && (
          <div className="signup-step-content">
            <section className="signup-target">
              <span>{roleLabels[role]} 계정</span>
              <b>{role==="guardian"&&targetNames.length>1?`연결 예정 자녀 ${targetNames.length}명`:targetName}</b>
              {role==="guardian"&&targetNames.length>1?<div className="signup-target-children">{targetNames.map(name=><em key={name}>{name}</em>)}</div>:null}
              <small>{role==="guardian"&&targetNames.length>1?"가입 완료와 동시에 위 자녀들이 모두 연결됩니다.":"이 연결 정보는 가입 후 자동으로 적용됩니다."}</small>
            </section>
            <form onSubmit={register}>
              <label>
                이름
                <input required disabled={role === "student"} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="실명을 입력해 주세요" />
                {role === "student" && <small>학생 이름은 학원에 등록된 정보로 자동 적용됩니다.</small>}
              </label>
              <label>
                이메일
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
                <small className="signup-email-help">이메일 아이디를 입력한 뒤 자주 쓰는 주소를 선택할 수 있어요.</small>
              </label>
              <div className="signup-email-domains" aria-label="자주 쓰는 이메일 주소">
                {COMMON_EMAIL_DOMAINS.map(([label,domain])=><button type="button" key={domain} onClick={()=>{
                  const local=email.trim().split("@")[0];
                  if(!local){setMessage("이메일 아이디를 먼저 입력해 주세요.");return;}
                  setEmail(`${local}@${domain}`);setMessage("");
                }}>{label}<small>@{domain}</small></button>)}
              </div>
              {role === "guardian" && (
                <label>
                  연락처
                  <input required inputMode="tel" value={phone} onChange={(event) => setPhone(formatPhoneNumber(event.target.value))} placeholder="010-0000-0000" />
                </label>
              )}
              <div className="signup-passwords">
                <label>
                  비밀번호
                  <input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="8자 이상" />
                </label>
                <label>
                  비밀번호 확인
                  <input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="한 번 더 입력" />
                </label>
              </div>
              {message && <p className="auth-error">{message}</p>}
              <button className="primary" disabled={loading}>
                {loading ? "가입 중…" : "회원가입 완료"}
              </button>
            </form>
          </div>
        )}
        {step === 3 && (
          <div className="signup-complete">
            <i>✓</i>
            <p className="auth-copy">
              등록한 이메일과 비밀번호로
              <br />
              바로 로그인할 수 있습니다.
            </p>
            <button className="primary signup-finish" onClick={onBack}>
              로그인하러 가기
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function GuardianSelfSignup({supabase,onBack}:{supabase:SupabaseClient;onBack:()=>void}){
  const[done,setDone]=useState(false),[loading,setLoading]=useState(false),[message,setMessage]=useState("");
  const[email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[guardianName,setGuardianName]=useState(""),[guardianPhone,setGuardianPhone]=useState(""),[studentName,setStudentName]=useState(""),[school,setSchool]=useState(""),[grade,setGrade]=useState("");
  const submit=async(event:FormEvent)=>{event.preventDefault();if(password!==confirm){setMessage("비밀번호가 서로 일치하지 않습니다.");return}setLoading(true);setMessage("");const{error}=await supabase.functions.invoke("guardian-self-signup",{body:{email,password,guardianName,guardianPhone,studentName,school,grade}});if(error){let text=error.message;const context=(error as{context?:Response}).context;if(context)try{const body=await context.clone().json()as{error?:string};if(body.error)text=body.error}catch{}setMessage(text)}else setDone(true);setLoading(false)};
  return <main className="auth-shell"><section className="auth-card signup-card guardian-self-signup"><button type="button" className="signup-back" aria-label="로그인으로 돌아가기" onClick={onBack}>‹</button><AuthBrand compact/><header className="signup-heading"><p className="signup-eyebrow">학부모 회원가입</p><h1>{done?"연결 요청을 보냈어요":"자녀 연결 요청"}</h1></header>{done?<div className="signup-complete"><i>✓</i><p className="auth-copy">관리자가 학생 정보를 확인한 뒤 승인합니다.<br/>승인 후 등록한 이메일과 비밀번호로 로그인해 주세요.</p><button className="primary signup-finish" onClick={onBack}>로그인으로 돌아가기</button></div>:<><p className="auth-copy guardian-request-copy">학생부와 안전하게 연결할 수 있도록 학부모님과 자녀 정보를 입력해 주세요.</p><form onSubmit={submit}><div className="guardian-request-grid"><label>학부모 이름<input required value={guardianName} onChange={event=>setGuardianName(event.target.value)} placeholder="실명을 입력해 주세요"/></label><label>학부모 연락처<input required inputMode="tel" value={guardianPhone} onChange={event=>setGuardianPhone(formatPhoneNumber(event.target.value))} placeholder="010-0000-0000"/></label><label>자녀 이름<input required value={studentName} onChange={event=>setStudentName(event.target.value)} placeholder="학생 이름"/></label><label>학교<input value={school} onChange={event=>setSchool(event.target.value)} placeholder="예: 서해고등학교"/></label><label>학년<input value={grade} onChange={event=>setGrade(event.target.value)} placeholder="예: 고1"/></label><label>학부모 로그인 이메일<input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="학부모님 이메일"/></label></div><div className="signup-passwords"><label>학부모 로그인 비밀번호<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={event=>setPassword(event.target.value)} placeholder="8자 이상"/></label><label>학부모 로그인 비밀번호 확인<input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={event=>setConfirm(event.target.value)} placeholder="한 번 더 입력"/></label></div>{message&&<p className="auth-error">{message}</p>}<button className="primary" disabled={loading}>{loading?"요청 등록 중…":"회원가입·자녀 연결 요청"}</button></form></>}</section></main>;
}

function LoadingScreen() {
  return (
    <main className="auth-loading-shell" role="status" aria-live="polite">
      <section className="auth-loading-content">
        <div className="auth-loading-brand">
          <img src="/app-icon-192-v13.png" alt="" />
          <p><strong>학원 운영노트</strong><span>WORKSPACE</span></p>
        </div>
        <p className="auth-loading-copy">오늘의 배움을 불러오고 있어요</p>
        <span className="auth-loading-progress" aria-hidden="true"><i /></span>
      </section>
    </main>
  );
}
function ConfigurationScreen() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <img src="/hansalmae-logo.png" alt="한살매 로고" />
        <h1>연결 설정이 필요합니다</h1>
        <p className="auth-copy">Supabase 공개 URL과 anon key를 환경 변수에 등록해 주세요.</p>
      </section>
    </main>
  );
}
function AccessPendingScreen({ email, error, onSignOut }: { email: string; error: string; onSignOut: () => void }) {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <img src="/hansalmae-logo.png" alt="한살매 로고" />
        <h1>접근 권한 확인</h1>
        <p className="auth-copy">{error || `${email} 계정에 아직 역할이 지정되지 않았습니다.`}</p>
        <button className="secondary-button" onClick={onSignOut}>
          다른 계정으로 로그인
        </button>
      </section>
    </main>
  );
}

function Stat({ label, value, unit, detail, icon, tone }: { label: string; value: string; unit: string; detail: string; icon: string; tone: string }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div>
        <span>{label}</span>
        <p>
          <strong>{value}</strong> {unit}
        </p>
        <small>{detail}</small>
      </div>
    </article>
  );
}
function PanelHeader({ title, action, onClick }: { title: string; action?: string; onClick?: () => void }) {
  return (
    <div className="panel-header">
      <h2>{title}</h2>
      {action && (
        <button onClick={onClick}>
          {action} <span>›</span>
        </button>
      )}
    </div>
  );
}
function Activity({ icon, tone, title, meta }: { icon: string; tone: string; title: string; meta: string }) {
  return (
    <div className="activity">
      <span className={`notice-icon ${tone}`}>{icon}</span>
      <div>
        <b>{title}</b>
        <small>{meta}</small>
      </div>
    </div>
  );
}

function studentMatchesContactSearch(student:StudentRow,query:string){
 const text=query.trim().toLowerCase();
 if(!text)return true;
 if([student.name,student.school??"",student.grade??"",...getStudentSubjects(student)].some(value=>value.toLowerCase().includes(text)))return true;
 const digits=text.replace(/\D/g,"");
 if(!/^[\d\s()+-]+$/.test(text)||digits.length<4)return false;
 return [student.phone,...(student.guardianPhones??[])].some(phone=>!!phone&&phone.replace(/\D/g,"").includes(digits));
}
