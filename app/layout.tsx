import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./teacher-picker-overflow.css";
import "./tuition-settlement.css";
import "./expense-board.css";
import "./teacher-workspace.css";
import "./analytics.css";
import "./backup.css";
import "./bulk-import.css";
import "./bulk-account.css";
import "./continuation-polish.css";
import "./class-home-polish.css";
import "./family-kidsnote.css";
import "./family-learning-note.css";
import "./family-learning-report-feed.css";
import "./family-schedule.css";
import "./report-comments.css";
import "./report-comment-reactions.css";
import "./notification-mobile-fix.css";
import "./staff-report-read-status.css";
import "./compact-read-status.css";
import "./learning-efficiency.css";
import "./learning-board-four-columns.css";
import "./exam-category-header.css";
import "./exam-category-modal-polish.css";
import "./menu-editor-polish.css";
import "./sidebar-inline-editor.css";
import "./class-creator-polish.css";
import "./learning-sheet-polish.css";
import "./kidsnote-final-polish.css";
import "./correction-management.css";
import "./correction-slot-assistants.css";
import "./correction-report.css";
import "./correction-management-override.css";
import "./correction-calendar-polish.css";
import "./correction-history-filter-polish.css";
import "./correction-subject-groups.css";
import "./correction-subject-tabs.css";
import "./weekly-timetable-compact.css";
import "./student-page-polish.css";
import "./class-modal-repair.css";
import "./correction-timetable-names.css";
import "./correction-direct-badges.css";
import "./student-learning-history.css";
import "./student-learning-history-fit.css";
import "./class-common-record-compact.css";
import "./class-record-compact.css";
import "./invite-signup.css";
import "./account-settings-polish.css";
import "./desktop-design-system.css";
import "./mobile-design-system.css";
import "./family-mobile-app.css";
import "./family-grades-view.css";
import "./staff-mobile-app.css";
import "./grade-progression-board.css";
import "./absence-makeup.css";
import "./academic-calendar.css";
import "./mobile-layout-optimization.css";
import "./mobile-correction-workspace.css";
import "./class-subject-filters.css";
import "./app-install-prompt.css";
import "./app-install-menu.css";
import "./vocabulary-test-generator.css";
import "./student-detail-controls.css";
import "./student-academic-records.css";
import "./student-delete-confirm-polish.css";
import "./lesson-roster-override.css";
import "./schedule-conflict-alert.css";
import "./student-detail-desktop-readability.css";
import "./class-workspace-desktop-polish.css";
import "./class-student-schedule-assignment.css";
import "./staff-mobile-first-pass.css";
import "./app-update-manager.css";
import "./academic-mobile-fit.css";
import { EscapeModalCloser } from "./escape-modal-closer";
import { ClassEditorPermanentDelete } from "./class-editor-permanent-delete";
import { AppDialogHost } from "./app-dialog";
import { CorrectionSubjectTabs } from "./correction-subject-tabs";
import { CorrectionHubUnified } from "./correction-hub-unified";
import { AppUpdateManager } from "./app-update-manager";
import "./special-layout-bounds.css";
import "./tuition-mobile-cards.css";
import "./renewal-theme.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://academy.example"),
  title: "학원 운영노트",
  description: "학생·학부모·선생님을 위한 수업, 시간표, 출결 및 학습 기록 서비스",
  manifest: "/manifest.webmanifest",
  applicationName: "학원 운영노트",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "학원 운영노트",
  },
  icons: {
    icon: [{ url: "/favicon-hsm-v14.png", sizes: "64x64", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon-v13.png", sizes: "180x180", type: "image/png" }],
  },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "학원 운영노트",
    title: "학원 운영노트",
    description: "학생·학부모·선생님을 위한 수업, 시간표, 출결 및 학습 기록 서비스",
    images: [{ url: "/og-hansalmae-note-v8.png", width: 1200, height: 630, alt: "학원 운영노트" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "학원 운영노트",
    description: "학생·학부모·선생님을 위한 수업, 시간표, 출결 및 학습 기록 서비스",
    images: ["/og-hansalmae-note-v8.png"],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#243f61",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const currentVersion = process.env.VERCEL_GIT_COMMIT_SHA ?? "development";
  return <html lang="ko"><body className="renewal-app"><AppUpdateManager currentVersion={currentVersion} /><AppDialogHost /><EscapeModalCloser /><ClassEditorPermanentDelete /><CorrectionSubjectTabs /><CorrectionHubUnified />{children}</body></html>;
}
