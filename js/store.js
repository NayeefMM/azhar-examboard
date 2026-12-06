(function (global) {
  'use strict';

  const STORAGE_KEY = 'azhar_exam_board_state_v1';
  const SESSION_KEY = 'azhar_exam_board_session_v1';
  const UI_LANG_KEY = 'azhar_exam_board_ui_lang_v1';

  let state = null;
  let currentUserId = null;
  let uiLang = 'en';
  let backendAvailable = false;
  const listeners = new Set();

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').trim();
  }

  function sanitizeHtml(html) {
    const allowedTags = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'SUB', 'SUP', 'UL', 'OL', 'LI', 'BR', 'P', 'DIV', 'SPAN']);
    const container = document.createElement('div');
    container.innerHTML = html || '';

    function cleanNode(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        return document.createTextNode(node.textContent);
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return null;
      }
      const tag = node.tagName.toUpperCase();
      if (!allowedTags.has(tag)) {
        const frag = document.createDocumentFragment();
        Array.from(node.childNodes).forEach((child) => {
          const cleaned = cleanNode(child);
          if (cleaned) frag.appendChild(cleaned);
        });
        return frag;
      }
      const el = document.createElement(tag.toLowerCase());
      if (tag === 'SPAN' || tag === 'P' || tag === 'DIV') {
        const dir = node.getAttribute('dir');
        const lang = node.getAttribute('lang');
        if (dir === 'rtl' || dir === 'ltr' || dir === 'auto') el.setAttribute('dir', dir);
        if (lang && ['en', 'ar', 'ml', 'ur'].includes(lang)) el.setAttribute('lang', lang);
      }
      Array.from(node.childNodes).forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) el.appendChild(cleaned);
      });
      return el;
    }

    const out = document.createElement('div');
    Array.from(container.childNodes).forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) out.appendChild(cleaned);
    });
    return out.innerHTML;
  }

  function notify() {
    listeners.forEach((fn) => {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  function saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('localStorage save failed:', e);
    }
    if (backendAvailable && window.location.protocol.startsWith('http')) {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      }).catch(() => {});
    }
  }

  async function init() {
    const savedLang = localStorage.getItem(UI_LANG_KEY);
    if (savedLang && global.AzharI18n.LANG_META[savedLang]) {
      uiLang = savedLang;
    }
    global.AzharI18n.applyDocumentLocale(uiLang);

    // Try optional Java backend persistence if running via AzharServer
    if (window.location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/api/state', { method: 'GET' });
        if (res.ok) {
          const remote = await res.json();
          backendAvailable = true;
          if (remote && Array.isArray(remote.users) && Array.isArray(remote.papers)) {
            state = remote;
          }
        }
      } catch (_) {
        backendAvailable = false;
      }
    }

    if (!state) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.papers)) {
            state = parsed;
          }
        }
      } catch (_) {}
    }

    if (!state) {
      state = global.AzharSeedData.buildSeedData();
      saveLocal();
    }

    const savedSession = localStorage.getItem(SESSION_KEY);
    if (savedSession) {
      const found = state.users.find((u) => u.id === savedSession && u.active);
      if (found) currentUserId = found.id;
    }
    notify();
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getUiLang() {
    return uiLang;
  }

  function setUiLang(lang) {
    if (!global.AzharI18n.LANG_META[lang]) return;
    uiLang = lang;
    localStorage.setItem(UI_LANG_KEY, lang);
    global.AzharI18n.applyDocumentLocale(lang);
    notify();
  }

  function getState() {
    return state;
  }

  function isBackendAvailable() {
    return backendAvailable;
  }

  function getCurrentUser() {
    if (!state || !currentUserId) return null;
    return state.users.find((u) => u.id === currentUserId && u.active) || null;
  }

  function login(email, password) {
    const norm = (email || '').trim().toLowerCase();
    const user = state.users.find((u) => u.email.toLowerCase() === norm && u.password === password);
    if (!user) return { ok: false, error: 'Invalid email address or password.' };
    if (!user.active) return { ok: false, error: 'This account has been deactivated by the Administrator.' };
    currentUserId = user.id;
    localStorage.setItem(SESSION_KEY, user.id);
    notify();
    return { ok: true, user };
  }

  function loginDemo(userId) {
    const user = state.users.find((u) => u.id === userId);
    if (!user || !user.active) return { ok: false, error: 'Demo account is inactive.' };
    currentUserId = user.id;
    localStorage.setItem(SESSION_KEY, user.id);
    notify();
    return { ok: true, user };
  }

  function logout() {
    currentUserId = null;
    localStorage.removeItem(SESSION_KEY);
    notify();
  }

  function getDepartmentById(id) {
    return state.departments.find((d) => d.id === id) || null;
  }

  function getSubjectById(id) {
    return state.subjects.find((s) => s.id === id) || null;
  }

  function getUserById(id) {
    return state.users.find((u) => u.id === id) || null;
  }

  function getAssignedSubjectsForUser(user) {
    if (!user) return [];
    if (user.role === 'admin') return state.subjects;
    if (user.role === 'hod') {
      return state.subjects.filter(
        (s) => s.departmentId === user.departmentId || (user.assignedSubjectIds || []).includes(s.id)
      );
    }
    return state.subjects.filter((s) => (user.assignedSubjectIds || []).includes(s.id));
  }

  function getVisiblePapersForUser(user) {
    if (!user) return [];
    if (user.role === 'admin') return state.papers;
    if (user.role === 'hod') {
      return state.papers.filter((p) => p.departmentId === user.departmentId);
    }
    const assigned = new Set(user.assignedSubjectIds || []);
    return state.papers.filter((p) => assigned.has(p.subjectId) || p.createdBy === user.id);
  }

  function canEditPaper(user, paper) {
    if (!user || !paper) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'hod') return paper.departmentId === user.departmentId;
    if (user.role === 'teacher') {
      const assigned = new Set(user.assignedSubjectIds || []);
      const ownsSubject = assigned.has(paper.subjectId) || paper.createdBy === user.id;
      return ownsSubject && (paper.status === 'draft' || paper.status === 'revision');
    }
    return false;
  }

  function canProofreadPaper(user, paper) {
    if (!user || !paper) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'hod') return paper.departmentId === user.departmentId;
    return false;
  }

  function canDeletePaper(user, paper) {
    if (!user || !paper) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'teacher') return paper.createdBy === user.id && paper.status === 'draft';
    return false;
  }

  function canExportOfficial(user) {
    return Boolean(user && user.role === 'admin');
  }

  function calculateQuestionMarks(q) {
    if (Array.isArray(q.subQuestions) && q.subQuestions.length > 0) {
      const subSum = q.subQuestions.reduce((acc, sq) => acc + (Number(sq.marks) || 0), 0);
      if (subSum > 0) return subSum;
    }
    return Number(q.marks) || 0;
  }

  function calculateSectionMarks(section) {
    return (section.questions || []).reduce((acc, q) => acc + calculateQuestionMarks(q), 0);
  }

  function calculatePaperMarks(paper) {
    return (paper.sections || []).reduce((acc, sec) => acc + calculateSectionMarks(sec), 0);
  }

  function createEmptyPaperForUser(user, subjectId) {
    const subjects = getAssignedSubjectsForUser(user);
    const subj = (subjectId && getSubjectById(subjectId)) || subjects[0] || state.subjects[0];
    const lang = subj ? subj.defaultLanguage : 'en';
    const dir = global.AzharI18n.getLangDir(lang);
    const now = new Date().toISOString();
    const paper = {
      id: uid('pap'),
      examTitle: 'Semester Examination 2026',
      academicTerm: '2026-27 • Regular',
      departmentId: subj ? subj.departmentId : (state.departments[0] ? state.departments[0].id : ''),
      subjectId: subj ? subj.id : '',
      language: lang,
      duration: '3 Hours',
      generalInstructions:
        lang === 'ar' ? 'أجب عن جميع الأسئلة بوضوح.' :
        lang === 'ur' ? 'تمام سوالات کے واضح جوابات تحریر کریں۔' :
        lang === 'ml' ? 'എല്ലാ ചോദ്യങ്ങൾക്കും വ്യക്തമായി ഉത്തരം എഴുതുക.' :
        'Answer all sections clearly. Marks are indicated against each question.',
      status: 'draft',
      createdBy: user.id,
      updatedBy: user.id,
      createdAt: now,
      updatedAt: now,
      reviewComments: [],
      sections: [
        {
          id: uid('sec'),
          title:
            lang === 'ar' ? 'القسم الأول' :
            lang === 'ur' ? 'حصہ اول' :
            lang === 'ml' ? 'വിഭാഗം എ' :
            'Section A — Short Answer Questions',
          instructions: '',
          language: lang,
          numberingStyle: lang === 'ar' ? 'arabic' : 'numeric',
          questions: [
            {
              id: uid('q'),
              language: lang,
              dir: dir,
              marks: 5,
              html: '',
              proofStatus: 'clean',
              proofNote: '',
              subQuestions: []
            }
          ]
        }
      ]
    };
    state.papers.unshift(paper);
    saveLocal();
    notify();
    return paper;
  }

  function getPaperById(id) {
    return state.papers.find((p) => p.id === id) || null;
  }

  function savePaper(updatedPaper, actorUser) {
    const idx = state.papers.findIndex((p) => p.id === updatedPaper.id);
    if (idx === -1) return null;
    const cleaned = clone(updatedPaper);
    cleaned.updatedAt = new Date().toISOString();
    if (actorUser) cleaned.updatedBy = actorUser.id;

    cleaned.sections.forEach((sec) => {
      sec.questions.forEach((q) => {
        q.html = sanitizeHtml(q.html);
        q.marks = calculateQuestionMarks(q);
        (q.subQuestions || []).forEach((sq) => {
          sq.html = sanitizeHtml(sq.html);
        });
      });
    });

    state.papers[idx] = cleaned;
    saveLocal();
    notify();
    return cleaned;
  }

  function deletePaper(paperId) {
    state.papers = state.papers.filter((p) => p.id !== paperId);
    saveLocal();
    notify();
  }

  function validatePaperForSubmission(paper) {
    const errors = [];
    if (!paper.examTitle || !paper.examTitle.trim()) errors.push('Examination Name is required.');
    if (!paper.subjectId) errors.push('Subject selection is required.');
    if (!paper.duration || !paper.duration.trim()) errors.push('Duration is required.');
    if (!paper.sections || paper.sections.length === 0) {
      errors.push('At least one section is required.');
    } else {
      paper.sections.forEach((sec, sIdx) => {
        if (!sec.title || !sec.title.trim()) {
          errors.push(`Section ${sIdx + 1} needs a title.`);
        }
        if (!sec.questions || sec.questions.length === 0) {
          errors.push(`Section "${sec.title || sIdx + 1}" must contain at least one question.`);
        } else {
          sec.questions.forEach((q, qIdx) => {
            if (!stripHtml(q.html)) {
              errors.push(`Section "${sec.title || sIdx + 1}", Question ${qIdx + 1} cannot be empty.`);
            }
            if (calculateQuestionMarks(q) <= 0) {
              errors.push(`Section "${sec.title || sIdx + 1}", Question ${qIdx + 1} must have marks > 0.`);
            }
          });
        }
      });
    }
    if (calculatePaperMarks(paper) <= 0) {
      errors.push('Total paper marks must be greater than 0.');
    }
    return { valid: errors.length === 0, errors };
  }

  function transitionPaperStatus(paperId, newStatus, commentText, actorUser) {
    const paper = getPaperById(paperId);
    if (!paper || !actorUser) return null;
    paper.status = newStatus;
    paper.updatedAt = new Date().toISOString();
    paper.updatedBy = actorUser.id;
    const text = (commentText || '').trim();
    const fallbackText =
      newStatus === 'submitted' ? 'Submitted for HoD proofreading.' :
      newStatus === 'approved' ? 'Proofread and approved.' :
      newStatus === 'revision' ? 'Returned for revision.' : 'Updated status.';

    paper.reviewComments = paper.reviewComments || [];
    paper.reviewComments.push({
      id: uid('cmt'),
      authorId: actorUser.id,
      authorName: actorUser.name,
      authorRole: actorUser.role,
      text: text || fallbackText,
      action: newStatus,
      createdAt: new Date().toISOString()
    });
    saveLocal();
    notify();
    return paper;
  }

  function addReviewComment(paperId, commentText, actorUser) {
    const paper = getPaperById(paperId);
    const text = (commentText || '').trim();
    if (!paper || !actorUser || !text) return null;
    paper.reviewComments = paper.reviewComments || [];
    paper.reviewComments.push({
      id: uid('cmt'),
      authorId: actorUser.id,
      authorName: actorUser.name,
      authorRole: actorUser.role,
      text,
      action: 'note',
      createdAt: new Date().toISOString()
    });
    paper.updatedAt = new Date().toISOString();
    saveLocal();
    notify();
    return paper;
  }

  // Admin: User, Department & Subject Management
  function upsertUser(userInput) {
    const emailNorm = (userInput.email || '').trim().toLowerCase();
    const duplicate = state.users.find((u) => u.email.toLowerCase() === emailNorm && u.id !== userInput.id);
    if (duplicate) return { ok: false, error: 'A user with that email already exists.' };

    if (userInput.id) {
      const idx = state.users.findIndex((u) => u.id === userInput.id);
      if (idx === -1) return { ok: false, error: 'User not found.' };
      const existing = state.users[idx];
      state.users[idx] = {
        ...existing,
        name: userInput.name.trim(),
        email: emailNorm,
        password: userInput.password ? userInput.password : existing.password,
        role: userInput.role,
        active: Boolean(userInput.active),
        departmentId: userInput.departmentId || '',
        assignedSubjectIds: Array.isArray(userInput.assignedSubjectIds) ? userInput.assignedSubjectIds : []
      };
    } else {
      state.users.push({
        id: uid('usr'),
        name: userInput.name.trim(),
        email: emailNorm,
        password: userInput.password || 'azhar123',
        role: userInput.role,
        active: userInput.active !== false,
        departmentId: userInput.departmentId || '',
        assignedSubjectIds: Array.isArray(userInput.assignedSubjectIds) ? userInput.assignedSubjectIds : []
      });
    }
    saveLocal();
    notify();
    return { ok: true };
  }

  function toggleUserActive(userId) {
    if (userId === currentUserId) {
      return { ok: false, error: 'You cannot deactivate your own active Admin session.' };
    }
    const user = getUserById(userId);
    if (!user) return { ok: false, error: 'User not found.' };
    user.active = !user.active;
    saveLocal();
    notify();
    return { ok: true };
  }

  function addDepartment(name, code) {
    if (!name.trim() || !code.trim()) return { ok: false, error: 'Department name and code are required.' };
    state.departments.push({ id: uid('dept'), name: name.trim(), code: code.trim().toUpperCase() });
    saveLocal();
    notify();
    return { ok: true };
  }

  function addSubject(code, name, departmentId, defaultLanguage) {
    if (!code.trim() || !name.trim() || !departmentId) {
      return { ok: false, error: 'Subject code, name, and department are required.' };
    }
    state.subjects.push({
      id: uid('sub'),
      code: code.trim().toUpperCase(),
      name: name.trim(),
      departmentId,
      defaultLanguage: defaultLanguage || 'en'
    });
    saveLocal();
    notify();
    return { ok: true };
  }

  function resetDemoData() {
    state = global.AzharSeedData.buildSeedData();
    const stillExists = state.users.find((u) => u.id === currentUserId);
    if (!stillExists) {
      currentUserId = null;
      localStorage.removeItem(SESSION_KEY);
    }
    saveLocal();
    notify();
  }

  function exportBackupJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `azhar-exam-board-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  global.AzharStore = {
    init,
    subscribe,
    uid,
    clone,
    stripHtml,
    sanitizeHtml,
    getUiLang,
    setUiLang,
    getState,
    isBackendAvailable,
    getCurrentUser,
    login,
    loginDemo,
    logout,
    getDepartmentById,
    getSubjectById,
    getUserById,
    getAssignedSubjectsForUser,
    getVisiblePapersForUser,
    canEditPaper,
    canProofreadPaper,
    canDeletePaper,
    canExportOfficial,
    calculateQuestionMarks,
    calculateSectionMarks,
    calculatePaperMarks,
    createEmptyPaperForUser,
    getPaperById,
    savePaper,
    deletePaper,
    validatePaperForSubmission,
    transitionPaperStatus,
    addReviewComment,
    upsertUser,
    toggleUserActive,
    addDepartment,
    addSubject,
    resetDemoData,
    exportBackupJson
  };
})(window);
