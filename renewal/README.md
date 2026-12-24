# 전체 프로그램 상업용 리뉴얼

기준: hansalmae-student-manager/main, `951b73d7e9451eb8d468fb2ec4f928c24ab370d9`.
작업 브랜치: `commercial/full-renewal`. 기존 main, 운영 Vercel, 운영 Supabase를 변경하지 않습니다.

## 보존 범위

기존 app/public/supabase/tests 778개 파일을 유지했습니다. 화면/로직 파일 245개, SQL 마이그레이션 316개, Edge Function 파일 12개가 포함됩니다. 원본 28개 View와 메뉴, 역할별 접근 구성을 보존합니다.

| 기능 | 보존한 코드 |
|---|---|
| 학생·보호자·개별 기록·재원 상태 | app/page.tsx, student-detail-hub, student-lifecycle-* |
| 반·수업 기록·출결·보강·첨삭 | teacher-class-workspace, class-learning-board, attendance-board, makeup-board, correction-* |
| 정규/첨삭/차량 시간표·편성 | teacher-schedule-hub, weekly-timetable, planner/ |
| 수납·원비 정책·수납 취소/수정·지출 | tuition-board, tuition-rules-board, expense-board |
| 학생/항목 선택·엑셀·연락처·인쇄/PDF | tuition-export-*, contact-export-*, student-roster-print-*, timetable-print-* |
| 문자·알림톡·공지·발송 기록 | communication-board, alimtalk-*, supabase/functions/ |
| 단어출제·기출자료실·시험지 | vocabulary-test-generator, exam-* |
| 학부모/학생 화면·상담·알림·통계·백업 | family-*, consultation-board, notification-center, operations-analytics, backup-board |
| 계정·초대·직원 권한 | settings-board, invite-manager, 원본 RLS/함수 |

`npm run test:parity`는 원본 파일 누락, 허용하지 않은 로직 변경, 메뉴·역할·RPC 호출 누락을 검사합니다. 이 검사는 실제 DB에서 모든 기능이 동작한다는 인증이 아닙니다.

## 변경 내용

- 기존 React 화면 전체를 사용하고 화면 전용 `app/renewal-theme.css`로 네이비·화이트 UI 적용.
- 원본 인쇄/PDF CSS와 수납·시간표·문자 처리 로직은 변경하지 않음.
- 상업용 DB를 명시하지 않거나 기존 운영 프로젝트를 지정하면 연결 거부.
- Vercel용 Next 빌드와 별도 검토용 Vite 빌드를 분리.
- `renewal/preview/`는 가상 데이터를 반환하는 읽기 전용 어댑터. 미지원 호출과 모든 저장·발송·Storage 쓰기는 오류로 거부. 실제 계정/학생을 복사하지 않음.

## 실행

- 원본 구조의 상업용 앱: `npm run dev:renewal`
- Vercel 빌드: `npm run build:vercel`
- 가상 자료 검토본: `npm run preview:renewal`
- 검토본 빌드: `npm run build:review`

상업용 앱 연결에는 전용 프로젝트의 NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_RENEWAL_PROJECT_REF가 모두 필요합니다. 기존 운영 프로젝트는 이 값으로도 사용할 수 없습니다.

## 출시 상태: 출시 전 개발본

현재 온라인 링크는 화면 검토본이며 실제 다중 학원 서비스가 아닙니다. 기존 프로그램이 복사되었다는 것과 모든 기능의 다중 학원 전환이 끝났다는 것은 다릅니다.

1. `commercial/supabase`의 새 기초 스키마는 원본의 전체 316개 마이그레이션과 호환되는 대체품이 아닙니다. 기존 모든 테이블/RPC/RLS/Storage/Edge Functions를 학원 단위로 이관한 후 연결해야 합니다. 두 마이그레이션 묶음을 운영 DB에 함께 실행하지 마십시오.
2. 원본에서 고정된 학원 이름, 인쇄 머리말, 초대 URL, 발신번호/문자 설정은 학원 설정으로 치환해야 합니다. 지금은 인쇄 동작 보존을 위해 원형을 유지했습니다.
3. 새 DB에서 학생 등록→수업/출결→청구/수납→엑셀/인쇄→문자 흐름, 직원/학부모 권한, 교차 학원 차단, 백업 복원 검증이 필요합니다.
4. 실제 데이터, Supabase 클라우드, 문자 키, 유료 프로젝트, Vercel 운영 배포는 연결하거나 생성하지 않았습니다.

## 검증

- 원본 778파일 보존 검사 통과, 775파일 바이트 동일(3파일은 화면 틀·메타데이터·DB 연결 차단만 변경).
- 타입 검사와 Vercel용 Next production build 성공.
- 수납/엑셀/연락처/인쇄/시간표/로더/연결차단 관련 57개 테스트 통과, 별도 검토 어댑터 격리 2개 테스트 통과.
- 원본 수납 로더 테스트의 VM에 amounts 의존성이 누락되어 3건 실패함을 발견. 운영 코드는 변경하지 않고 renewal/tests의 보완 하네스에서 실제 amounts 함수를 주입해 월별 경합/오류/재시도를 재검증함.
- 브라우저에서 대시보드, 학생 명단, 명단 인쇄 옵션, 원비/면제 미수금, 전과목 시간표, 주요 메뉴 전환 확인.
- 모든 메뉴의 실제 저장·발송, 모바일 전체 흐름, 모든 인쇄 결과는 아직 통합 검증되지 않음. 일부 상세 화면은 검토 데이터 미지원 안내가 표시될 수 있음.
