export const roleLabels = Object.freeze({
  owner: '원장', manager: '운영관리자', billing: '수납담당', teacher: '강사', assistant: '조교',
});

// UI hints only. Every operation is independently authorized by PostgreSQL.
export function capabilities(role) {
  const owner = role === 'owner';
  const office = owner || role === 'manager';
  return Object.freeze({
    manageStaff: owner,
    manageAcademy: owner,
    manageStudents: office,
    manageClasses: office,
    readContacts: office || role === 'billing',
    manageBilling: owner || role === 'billing',
    recordAttendance: office || role === 'teacher' || role === 'assistant',
    writeLearningRecords: office || role === 'teacher',
    readAudit: owner,
  });
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function academyId(value) {
  if (typeof value !== 'string' || !uuid.test(value)) throw new Error('학원을 선택해 주세요.');
  return value;
}

// This module accepts only the separately configured commercial client.
// Schema is always explicit; never fall back to legacy public RPCs/tables.
export function academyRepository(client, selectedAcademyId) {
  const id = academyId(selectedAcademyId);
  const api = client.schema('commercial');
  const scoped = table => api.from(table).select('*').eq('academy_id', id);
  return Object.freeze({
    academyId: id,
    students: () => scoped('students').order('name'),
    classes: () => scoped('classes').order('name'),
    staff: () => scoped('memberships'),
    contacts: () => scoped('student_contacts'),
    attendance: () => scoped('attendance'),
    setStaff: (userId, role, active = true) => {
      if (!Object.hasOwn(roleLabels, role)) throw new Error('직원 권한을 확인해 주세요.');
      return api.rpc('set_staff_membership', {
        p_academy_id: id, p_user_id: userId, p_role: role, p_active: active,
      });
    },
    assignStaff: (classId, userId, assigned = true) => api.rpc('assign_class_staff', {
      p_academy_id: id, p_class_id: classId, p_user_id: userId, p_assigned: assigned,
    }),
    createStudent: ({name, school = null, grade = null}) => api.from('students')
      .insert({academy_id: id, name, school, grade}).select().single(),
  });
}

export async function listMyAcademies(client) {
  // RLS returns only current active memberships; no local role override.
  return client.schema('commercial').from('academies').select('id,name').order('name');
}
