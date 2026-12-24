// 数据库行（snake_case）→ 前端契约对象（camelCase）
function parseJson(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v === null || v === undefined ? fallback : v;
  } catch (err) {
    return fallback;
  }
}

/** users 行 → 与前端 DEMO_USERS 一致的用户形状；绝不包含 password_hash / account */
export function rowToUser(row) {
  if (!row) return null;
  if (row.role === 'student') {
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      avatarText: row.avatar_text || '',
      subtitle: row.subtitle || '',
      college: row.college || '',
      major: row.major || '',
      className: row.major_class || '',
      studentId: row.student_id || '',
      phone: row.phone || ''
    };
  }
  const base = {
    id: row.id,
    name: row.name,
    role: row.role,
    avatarText: row.avatar_text || '',
    subtitle: row.subtitle || '',
    college: row.college || ''
  };
  if (row.role === 'organizer') {
    base.organization = row.organization || row.organizer_name || '';
    base.title = row.title || '';
    base.phone = row.phone || '';
  } else if (row.role === 'admin') {
    base.title = row.title || '';
    base.phone = row.phone || '';
  }
  return base;
}

export function rowToActivity(row) {
  if (!row) return null;
  const activity = {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    tag: row.tag,
    cover: parseJson(row.cover, {}),
    startTime: row.start_time,
    endTime: row.end_time,
    registrationDeadline: row.registration_deadline,
    location: row.location,
    organizer: row.organizer,
    organizerId: row.organizer_id,
    capacity: Number(row.capacity) || 0,
    auditRequired: !!row.audit_required,
    status: row.status,
    description: parseJson(row.description, []),
    highlights: parseJson(row.highlights, []),
    notices: parseJson(row.notices, []),
    contact: row.contact || '',
    targetAudience: row.target_audience || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    views: Number(row.views) || 0
  };
  if (row.reject_reason !== null && row.reject_reason !== undefined && row.reject_reason !== '') activity.rejectReason = row.reject_reason;
  return activity;
}

export function rowToRegistration(row) {
  if (!row) return null;
  const reg = {
    id: row.id,
    activityId: row.activity_id,
    userId: row.user_id,
    name: row.name,
    studentId: row.student_id,
    college: row.college,
    majorClass: row.major_class,
    phone: row.phone,
    remark: row.remark || '',
    status: row.status,
    checkedIn: !!row.checked_in,
    createdAt: row.created_at,
    checkinCode: row.checkin_code
  };
  if (row.reviewed_at) reg.reviewedAt = row.reviewed_at;
  if (row.reviewed_by) reg.reviewedBy = row.reviewed_by;
  if (row.review_reason) reg.reviewReason = row.review_reason;
  if (row.checked_in_at) reg.checkedInAt = row.checked_in_at;
  if (row.checked_in_by) reg.checkedInBy = row.checked_in_by;
  if (row.cancelled_at) reg.cancelledAt = row.cancelled_at;
  return reg;
}
