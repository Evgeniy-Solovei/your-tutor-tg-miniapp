import { getDevTgId, getInitData, getUnsafeUser, isDevBypass } from './telegram.js';

const API_BASE = '/api/tutor';

function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  // Официальный способ ngrok free не показывать warning на API-запросах
  headers['ngrok-skip-browser-warning'] = 'true';
  const webToken = localStorage.getItem('tutor_web_token');
  const initData = getInitData();

  if (webToken) {
    headers.Authorization = `Bearer ${webToken}`;
  } else if (initData) {
    headers['Telegram-Init-Data'] = initData;
    headers.Authorization = `tma ${initData}`;
  } else if (isDevBypass()) {
    const id = getDevTgId() || getUnsafeUser()?.id;
    if (id) headers['Telegram-Dev-User'] = String(id);
  }
  return headers;
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: options.signal || controller.signal,
      headers: { ...authHeaders(), ...(options.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.detail || data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Сервер не ответил за 15 секунд. Попробуй ещё раз.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  authRegister: (payload) =>
    request('/auth/register/', { method: 'POST', body: JSON.stringify(payload) }),
  authLogin: (payload) =>
    request('/auth/login/', { method: 'POST', body: JSON.stringify(payload) }),
  authLogout: () => request('/auth/logout/', { method: 'POST' }),
  createTelegramSession: () => request('/auth/telegram-session/', { method: 'POST' }),
  checkTelegramSession: (sessionId) =>
    request(`/auth/telegram-session/${encodeURIComponent(sessionId)}/`),
  issueTelegramLink: () => request('/auth/telegram-link/', { method: 'POST' }),
  unlinkTelegram: () => request('/auth/telegram-unlink/', { method: 'POST' }),
  bootstrap: () => request('/bootstrap/'),
  me: () => request('/me/'),
  register: (payload) =>
    request('/me/register/', { method: 'POST', body: JSON.stringify(payload) }),
  updateProfile: (payload) =>
    request('/me/profile/', { method: 'PATCH', body: JSON.stringify(payload) }),
  config: () => request('/config/'),
  setWebAppUrl: (web_app_url) =>
    request('/config/web-app-url/', {
      method: 'POST',
      body: JSON.stringify({ web_app_url }),
    }),
  cities: (q = '') => request(`/cities/?q=${encodeURIComponent(q)}`),
  schools: (cityId, q = '') =>
    request(`/cities/${cityId}/schools/?q=${encodeURIComponent(q)}`),
  subjects: () => request('/knowledge/subjects/'),
  tracks: (subjectId) => request(`/knowledge/subjects/${subjectId}/tracks/`),
  catalog: () => request('/knowledge/catalog/'),
  examVariants: () => request('/knowledge/exam-variants/'),
  rehearsals: () => request('/knowledge/rehearsals/'),
  getGradeCurriculum: (grade, tgId = null) =>
    request(`/knowledge/grade/${grade}/${tgId ? `?tg_id=${tgId}` : ''}`),
  getExtraTasksSummary: (grade = 1, tgId = null) =>
    request(`/knowledge/extra-tasks/summary/?grade=${grade}${tgId ? `&tg_id=${tgId}` : ''}`),
  getTopicExtraTasks: (topicId, tgId = null) =>
    request(`/knowledge/topics/${topicId}/extra-tasks/${tgId ? `?tg_id=${tgId}` : ''}`),
  submitExtraTask: (taskId, answer, tgId = null) =>
    request(`/knowledge/extra-tasks/${taskId}/answer/`, {
      method: 'POST',
      body: JSON.stringify({ answer, tg_id: tgId }),
    }),
  startTopicPractice: (tgId, topicId = null, mode = null, grade = null, year = null) =>
    request(`/daily-session/${tgId}/`, {
      method: 'POST',
      body: JSON.stringify({ topic_id: topicId, mode: mode, grade: grade, year: year }),
    }),
  devUsers: () => request('/dev/users/'),
  stats: (tgId) => request(`/stats/${tgId}/`),
  scores: (tgId, page = 1) => request(`/scores/${tgId}/?page=${page}`),
  streak: (tgId) => request(`/streak/${tgId}/`),
  tariffs: () => request('/tariffs/'),
  daily: (tgId) => request(`/daily-session/${tgId}/`),
  izlozheniya: (tgId, q = '') =>
    request(`/izlozheniya/${tgId}/?q=${encodeURIComponent(q)}`),
  startIzlozhenie: (tgId, payload = {}) =>
    request(`/izlozheniya/${tgId}/start/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  leaderboard: (scope = 'country', extra = {}) => {
    const params = new URLSearchParams({ scope });
    if (extra.period) params.set('period', String(extra.period));
    if (extra.city_id) params.set('city_id', String(extra.city_id));
    if (extra.school_id) params.set('school_id', String(extra.school_id));
    if (extra.grade) params.set('grade', String(extra.grade));
    return request(`/leaderboard/?${params}`);
  },
  submit: (tgId, sessionTaskId, answerText, selectedOptionIds = []) =>
    request(`/submit-answer/${tgId}/`, {
      method: 'POST',
      body: JSON.stringify({
        session_task_id: sessionTaskId,
        answer_text: answerText,
        selected_option_ids: selectedOptionIds,
      }),
    }),
  explain: (tgId, sessionTaskId) =>
    request(`/learning/ai-explain/${tgId}/`, {
      method: 'POST',
      body: JSON.stringify({ session_task_id: sessionTaskId }),
    }),
  family: () => request('/family/'),
  familyInvite: (tgId) =>
    request(`/family/invite/${tgId}/`, { method: 'POST', body: '{}' }),
  familyLink: (code) =>
    request('/family/link/', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  familyReport: (payload) =>
    request('/family/report/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  familyUnlink: (studentId) =>
    request('/family/unlink/', {
      method: 'POST',
      body: JSON.stringify({ student_id: studentId }),
    }),
  familyStudentUnlink: (tgId, parentId) =>
    request(`/family/student-unlink/${tgId}/`, {
      method: 'POST',
      body: JSON.stringify({ parent_id: parentId }),
    }),
  dashboard: (tgId) => request(`/dashboard/${tgId}/`),
  createCheckout: (planCode) =>
    request('/payments/bepaid/checkout/', {
      method: 'POST',
      body: JSON.stringify({ plan_code: planCode }),
    }),
  startExam: (tgId, payload = {}) =>
    request(`/exam/${tgId}/start/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitExam: (tgId, payload = {}) =>
    request(`/exam/${tgId}/submit/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  pingSession: (durationSeconds = 30) =>
    request('/ping-session/', {
      method: 'POST',
      body: JSON.stringify({ duration_seconds: durationSeconds }),
    }),
};
