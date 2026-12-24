// Fictional review data. No live database, phone numbers, or authentication tokens.
export const teachers=[{id:'teacher-demo',name:'예시 선생님'}];
export const classes=[{id:'class-english',name:'고1 영어 A',subject:'영어',subject_id:'subject-english',subjectId:'subject-english',room:'1강의실',color:'#527da5',active:true},{id:'class-math',name:'중3 수학 A',subject:'수학',subject_id:'subject-math',subjectId:'subject-math',room:'2강의실',color:'#539b8b',active:true}];
export const students=['김가온','이서윤','박도현','최하린','정시우','윤지안'].map((name,i)=>({id:`student-demo-${i}`,name,school:i%2?'예시중학교':'예시고등학교',grade:i%2?'중3':'고1',status:i===5?'paused':'active',phone:null,guardianPhones:[],enrollments:[{class_id:classes[i%2].id,status:'active',classes:classes[i%2]}]}));
export const schedules=classes.flatMap((c,i)=>[1,3,5].map(day=>({id:`schedule-${i}-${day}`,classId:c.id,className:c.name,subject:c.subject,room:c.room,color:c.color,weekday:day,startTime:i?'16:00':'18:00',endTime:i?'17:30':'19:30',teachers,students:students.filter((s,j)=>j%2===i),teacherIds:teachers.map(t=>t.id)})));
export const classCards=classes.map(c=>({...c,teachers,schedules:schedules.filter(s=>s.classId===c.id),students:students.filter(s=>s.enrollments[0].class_id===c.id)}));
export const profile={id:'owner-review',display_name:'예시 원장',role:'admin',is_active:true,must_change_password:false};
const charges=students.map((s,i)=>{const amount=i%2?270000:350000,paid=i<3?amount:0;return {id:`charge-${i}`,studentId:s.id,studentName:s.name,school:s.school,grade:s.grade,studentPhone:null,guardianPhones:[],subjects:[classes[i%2].subject],classNames:[classes[i%2].name],classes:classes[i%2].name,lineItems:[{enrollmentId:`enrollment-${i}`,className:classes[i%2].name,amount}],baseAmount:amount,discountAmount:0,additionalAmount:0,totalAmount:amount,paidAmount:paid,balance:i===5?0:amount-paid,status:i===5?'waived':paid?'paid':'open',memo:'가상 자료',payments:paid?[{id:`payment-${i}`,amount:paid,method:'card',methodDetail:null,paidAt:'2026-12-10T03:00:00Z',memo:null,allocations:[]}]:[]};});
export const rpcData={
 current_user_role:'admin',get_app_menu_layout:null,user_list_preferences:{classOrder:[]},
 staff_student_roster_with_contacts:students,staff_student_weekly_timetables:[],staff_student_attendance_rates:[],staff_student_registration_classes:classes,staff_registration_schools:[{id:'school-a',name:'예시고등학교'},{id:'school-b',name:'예시중학교'}],
 staff_dashboard_live:{todayClasses:classCards.map((c,i)=>({id:c.id,name:c.name,time:i?'16:00':'18:00',room:c.room,color:c.color,teachers:'예시 선생님',enrolled:3,present:2})),attendance:{present:4,late:0,absent:0,checked:4,makeup:0},weekAttendance:[]},
 assignment_dashboard_count:{unsubmitted:0,reviewPending:0,total:0},consultation_dashboard_count:{overdue:0,upcoming:0},staff_pause_return_alerts:{overdue:0,upcoming:0,students:[]},
 staff_student_lifecycle_dashboard:{current:{all:6,active:5,paused:1,completed:0},period:{active:0,paused:0,completed:0},recent:[]},
 teacher_class_workspace:{classes:classCards,subjects:[],teachers},staff_manage_classes:classCards,
 staff_schedule_hub:{teachers,students,classes,classSchedules:schedules,corrections:[],correctionExceptions:[]},staff_vehicle_operations:{vehicles:[],vehicleExceptions:[],todayVehicles:[]},staff_class_schedule_rosters:classCards.map(c=>({classId:c.id,students:c.students})),staff_auto_vehicle_schedule:[],staff_manual_vehicle_data:{students,assignments:[]},
 tuition_board:{isStaff:true,items:charges},tuition_fee_policy_settings:{groups:[],subjects:[],discounts:[]},tuition_billing_settings:[],
 admin_expense_board:{items:[],scheduled:[],receipts:970000,receipts_billing:970000},
 communication_board:{isStaff:true,classes:classCards,students,announcements:[],messageLogs:[]},
 correction_management_board:{assignments:[],exceptions:[],students,staff:teachers,closureDays:[],weekStart:'2026-12-21'},staff_exam_categories:[],staff_correction_reports:[],
 admin_grade_progression_board:{academicYear:2027,available:false,prepared:false,earlyApplied:false,pendingCount:0,readyCount:0,items:[],schools:[]},
 staff_alimtalk_delivery_list:[],staff_alimtalk_ready_students:[],admin_backup_dashboard:{counts:{students:6,classes:2,learning:0,operations:0,billing:6,communications:0,vocabulary:0},recentLogs:[]},
 admin_operations_audit:{checkedAt:'2026-12-24T00:00:00Z',categories:[]},
 admin_operations_analytics:{students:{active:5,paused:1,completed:0,new:0,pausedInPeriod:0,completedInPeriod:0},billing:{charged:1860000,paid:970000,outstanding:620000},attendance:{total:4,present:4,late:0,absent:0,makeupNeeded:0,makeupCompleted:0},operations:{activeClasses:2,teachers:1,correctionStudents:0,vehicleStudents:0},classes:[],teachers:[],monthly:[]},
 exam_library_list:{items:[],total:0,schools:[]},
 admin_account_board:{accounts:[{id:profile.id,email:'owner@example.test',displayName:profile.display_name,phone:null,role:'admin',isActive:true,isSelf:true,studentId:null,studentName:null,guardianId:null,children:[]}],students,logs:[]},
 absence_makeup_board:{isStaff:true,role:'admin',teachers,items:[]},consultation_board:{isStaff:true,isAdmin:true,classes:classCards,students,overdueStudents:[],items:[],consultations:[]},
 staff_record_worklist:[],staff_schedule_reminder_people:teachers,staff_schedule_reminders:[],staff_report_comment_inbox:[],family_notification_center:[],family_report_reply_inbox:[],admin_account_help_board:[],staff_class_lesson_history:[],
 admin_timetable_source:{version:'review-1',classes:classCards.map(c=>({...c,teachers:teachers.map(t=>t.id)})),students,teachers,subjects:[],schedules,rooms:[]},
 staff_message_target_options:{classes:classCards,students,teachers,schools:[],grades:[]},staff_message_approval_board:{pending:0,approved:0,sent:0,failed:0,items:[]},staff_announcement_read_overview:[],
};
export const tables={profiles:[profile],classes,students,academy_subjects:classes.map(c=>({id:c.subject_id,name:c.subject,main_subject:c.subject,parent_id:null,active:true})),timetable_plans:[],vocabulary_word_sets:[]};
