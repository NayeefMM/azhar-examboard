(function (global) {
  'use strict';

  const filterState = {
    query: '',
    status: 'all',
    department: 'all',
    language: 'all'
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadge(status, uiLang) {
    const t = (k) => global.AzharI18n.t(k, uiLang);
    const map = {
      draft: ['badge-draft', t('statusDraft')],
      submitted: ['badge-submitted', t('statusSubmitted')],
      revision: ['badge-revision', t('statusRevision')],
      approved: ['badge-approved', t('statusApproved')]
    };
    const [cls, label] = map[status] || map.draft;
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function renderDashboard(root, helpers, options = {}) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const user = store.getCurrentUser();
    const uiLang = store.getUiLang();
    const t = (k) => i18n.t(k, uiLang);
    const state = store.getState();

    const visiblePapers = store.getVisiblePapersForUser(user);
    const assignedSubjects = store.getAssignedSubjectsForUser(user);
    const canExport = store.canExportOfficial(user);

    const totalCount = visiblePapers.length;
    const pendingCount = visiblePapers.filter((p) => p.status === 'submitted').length;
    const revisionCount = visiblePapers.filter((p) => p.status === 'revision').length;
    const approvedCount = visiblePapers.filter((p) => p.status === 'approved').length;

    const filtered = visiblePapers.filter((p) => {
      if (filterState.status !== 'all' && p.status !== filterState.status) return false;
      if (filterState.department !== 'all' && p.departmentId !== filterState.department) return false;
      if (filterState.language !== 'all' && p.language !== filterState.language) return false;
      if (filterState.query.trim()) {
        const q = filterState.query.trim().toLowerCase();
        const subj = store.getSubjectById(p.subjectId);
        const dept = store.getDepartmentById(p.departmentId);
        const hay = `${p.examTitle} ${p.academicTerm} ${subj ? subj.code + ' ' + subj.name : ''} ${dept ? dept.name : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const showSubjectsOnly = options.tab === 'subjects';

    root.innerHTML = `
      ${!showSubjectsOnly ? `
        <div class="stats-grid">
          <div class="stat-card">
            <span class="stat-label">${esc(t('totalPapers'))}</span>
            <span class="stat-value">${totalCount}</span>
            <span class="stat-sub">${esc(user.role === 'admin' ? 'Across all departments' : user.role === 'hod' ? 'Department scope' : 'Assigned subjects')}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">${esc(t('pendingReview'))}</span>
            <span class="stat-value" style="color:var(--status-submitted-ink);">${pendingCount}</span>
            <span class="stat-sub">Awaiting HoD / Admin check</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">${esc(t('needsRevisionCount'))}</span>
            <span class="stat-value" style="color:var(--status-revision-ink);">${revisionCount}</span>
            <span class="stat-sub">Returned with notes</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">${esc(t('approvedCount'))}</span>
            <span class="stat-value" style="color:var(--status-approved-ink);">${approvedCount}</span>
            <span class="stat-sub">Proofread & verified</span>
          </div>
        </div>
      ` : ''}

      ${(user.role === 'teacher' || showSubjectsOnly) ? `
        <div class="card">
          <div class="card-header">
            <div>
              <h3>${esc(t('mySubjects'))} (${assignedSubjects.length})</h3>
              <p class="muted small">Start typing a new structured question paper directly for any assigned subject.</p>
            </div>
          </div>
          <div class="card-body">
            ${assignedSubjects.length ? `
              <div class="subjects-grid">
                ${assignedSubjects.map((s) => {
                  const dept = store.getDepartmentById(s.departmentId);
                  const langMeta = i18n.getLangMeta(s.defaultLanguage);
                  const paperCount = visiblePapers.filter((p) => p.subjectId === s.id).length;
                  return `<div class="subject-card">
                    <div class="flex items-center justify-between gap-2">
                      <span class="badge badge-role">${esc(s.code)}</span>
                      <span class="badge badge-gold">${esc(langMeta.nativeName)} (${langMeta.dir.toUpperCase()})</span>
                    </div>
                    <strong class="${i18n.getScriptClass(s.defaultLanguage)}" dir="${langMeta.dir}">${esc(s.name)}</strong>
                    <div class="small muted">${esc(dept ? dept.name : '')} • ${paperCount} paper(s)</div>
                    <div>
                      <button type="button" class="btn btn-primary btn-sm w-full" data-create-subj="${esc(s.id)}">+ ${esc(t('createPaperForSubject'))}</button>
                    </div>
                  </div>`;
                }).join('')}
              </div>
            ` : `<div class="empty-state"><p>${esc(t('emptySubjects'))}</p></div>`}
          </div>
        </div>
      ` : ''}

      ${!showSubjectsOnly ? `
        <div class="card">
          <div class="card-header">
            <div class="filter-bar w-full">
              <div class="filter-controls">
                <input id="dash-search" class="input" placeholder="${esc(t('searchPlaceholder'))}" value="${esc(filterState.query)}" />
                <select id="dash-status" class="select">
                  <option value="all">${esc(t('allStatuses'))}</option>
                  <option value="draft" ${filterState.status === 'draft' ? 'selected' : ''}>${esc(t('statusDraft'))}</option>
                  <option value="submitted" ${filterState.status === 'submitted' ? 'selected' : ''}>${esc(t('statusSubmitted'))}</option>
                  <option value="revision" ${filterState.status === 'revision' ? 'selected' : ''}>${esc(t('statusRevision'))}</option>
                  <option value="approved" ${filterState.status === 'approved' ? 'selected' : ''}>${esc(t('statusApproved'))}</option>
                </select>
                ${user.role === 'admin' ? `
                  <select id="dash-dept" class="select">
                    <option value="all">${esc(t('allDepartments'))}</option>
                    ${state.departments.map((d) => `<option value="${esc(d.id)}" ${filterState.department === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
                  </select>
                ` : ''}
                <select id="dash-lang" class="select">
                  <option value="all">${esc(t('allLanguages'))}</option>
                  ${Object.values(i18n.LANG_META).map((m) => `<option value="${m.code}" ${filterState.language === m.code ? 'selected' : ''}>${esc(m.name)} (${esc(m.nativeName)})</option>`).join('')}
                </select>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="dash-new-paper">+ ${esc(t('newPaper'))}</button>
            </div>
          </div>

          <div class="card-body">
            ${filtered.length ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>${esc(t('examTitle'))}</th>
                      <th>${esc(t('subject'))}</th>
                      <th>${esc(t('department'))}</th>
                      <th>${esc(t('primaryLanguage'))}</th>
                      <th>${esc(t('marks'))}</th>
                      <th>${esc(t('status'))}</th>
                      <th>${esc(t('actions'))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered.map((p) => {
                      const subj = store.getSubjectById(p.subjectId);
                      const dept = store.getDepartmentById(p.departmentId);
                      const author = store.getUserById(p.createdBy);
                      const langMeta = i18n.getLangMeta(p.language);
                      const editable = store.canEditPaper(user, p);
                      const deletable = store.canDeletePaper(user, p);
                      const latestComment = (p.reviewComments && p.reviewComments.length)
                        ? p.reviewComments[p.reviewComments.length - 1]
                        : null;

                      return `<tr>
                        <td>
                          <strong>${esc(p.examTitle)}</strong>
                          <div class="small muted">${esc(p.academicTerm)} • By ${esc(author ? author.name : 'Faculty')}</div>
                          ${latestComment ? `<div class="small" style="color:var(--ink-secondary);margin-top:0.2rem;">💬 ${esc(latestComment.text.slice(0, 72))}${latestComment.text.length > 72 ? '…' : ''}</div>` : ''}
                        </td>
                        <td>
                          <span class="badge badge-role">${esc(subj ? subj.code : '-')}</span>
                          <div class="small" style="margin-top:0.2rem;">${esc(subj ? subj.name : '-')}</div>
                        </td>
                        <td>${esc(dept ? dept.name : '-')}</td>
                        <td>${esc(langMeta.nativeName)} <span class="muted small">(${langMeta.dir.toUpperCase()})</span></td>
                        <td><strong>${store.calculatePaperMarks(p)}</strong></td>
                        <td>${statusBadge(p.status, uiLang)}</td>
                        <td>
                          <div class="flex gap-1 wrap">
                            <button type="button" class="btn ${editable ? 'btn-primary' : 'btn-secondary'} btn-sm" data-open-paper="${esc(p.id)}">
                              ${esc(editable ? t('edit') : t('preview'))}
                            </button>
                            ${canExport ? `
                              <button type="button" class="btn btn-accent btn-sm" data-pdf-paper="${esc(p.id)}">PDF</button>
                              <button type="button" class="btn btn-secondary btn-sm" data-docx-paper="${esc(p.id)}">.DOCX</button>
                            ` : ''}
                            ${deletable ? `<button type="button" class="btn btn-danger btn-sm" data-del-paper="${esc(p.id)}">${esc(t('delete'))}</button>` : ''}
                          </div>
                        </td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>

              <div class="paper-cards-mobile">
                ${filtered.map((p) => {
                  const subj = store.getSubjectById(p.subjectId);
                  const langMeta = i18n.getLangMeta(p.language);
                  const editable = store.canEditPaper(user, p);
                  const deletable = store.canDeletePaper(user, p);
                  return `<div class="paper-mobile-card">
                    <div class="flex items-center justify-between gap-2">
                      <span class="badge badge-role">${esc(subj ? subj.code : '-')}</span>
                      ${statusBadge(p.status, uiLang)}
                    </div>
                    <strong>${esc(p.examTitle)}</strong>
                    <div class="small muted">${esc(subj ? subj.name : '-')} • ${esc(langMeta.nativeName)} (${langMeta.dir.toUpperCase()}) • ${store.calculatePaperMarks(p)} ${esc(t('marks'))}</div>
                    <div class="flex gap-2 wrap">
                      <button type="button" class="btn ${editable ? 'btn-primary' : 'btn-secondary'} btn-sm" data-open-paper="${esc(p.id)}">
                        ${esc(editable ? t('edit') : t('preview'))}
                      </button>
                      ${canExport ? `
                        <button type="button" class="btn btn-accent btn-sm" data-pdf-paper="${esc(p.id)}">PDF</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-docx-paper="${esc(p.id)}">.DOCX</button>
                      ` : ''}
                      ${deletable ? `<button type="button" class="btn btn-danger btn-sm" data-del-paper="${esc(p.id)}">${esc(t('delete'))}</button>` : ''}
                    </div>
                  </div>`;
                }).join('')}
              </div>
            ` : `<div class="empty-state"><p>${esc(t('emptyPapers'))}</p></div>`}
          </div>
        </div>
      ` : ''}
    `;

    // Bind Subject Create buttons
    root.querySelectorAll('[data-create-subj]').forEach((btn) => {
      btn.onclick = () => {
        const paper = store.createEmptyPaperForUser(user, btn.dataset.createSubj);
        helpers.openPaper(paper.id);
      };
    });

    if (!showSubjectsOnly) {
      const searchEl = root.querySelector('#dash-search');
      searchEl.oninput = (e) => {
        const cursor = e.target.selectionStart;
        filterState.query = e.target.value;
        renderDashboard(root, helpers, options);
        const nextSearch = root.querySelector('#dash-search');
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(cursor, cursor);
        }
      };
      root.querySelector('#dash-status').onchange = (e) => {
        filterState.status = e.target.value;
        renderDashboard(root, helpers, options);
      };
      const deptSel = root.querySelector('#dash-dept');
      if (deptSel) {
        deptSel.onchange = (e) => {
          filterState.department = e.target.value;
          renderDashboard(root, helpers, options);
        };
      }
      root.querySelector('#dash-lang').onchange = (e) => {
        filterState.language = e.target.value;
        renderDashboard(root, helpers, options);
      };
      root.querySelector('#dash-new-paper').onclick = () => {
        if (assignedSubjects.length === 0 && user.role === 'teacher') {
          helpers.toast(t('emptySubjects'), 'warning');
          return;
        }
        const paper = store.createEmptyPaperForUser(user);
        helpers.openPaper(paper.id);
      };
      root.querySelectorAll('[data-open-paper]').forEach((btn) => {
        btn.onclick = () => helpers.openPaper(btn.dataset.openPaper);
      });
      root.querySelectorAll('[data-pdf-paper]').forEach((btn) => {
        btn.onclick = () => {
          const p = store.getPaperById(btn.dataset.pdfPaper);
          if (p) global.AzharExport.exportPdf(p);
        };
      });
      root.querySelectorAll('[data-docx-paper]').forEach((btn) => {
        btn.onclick = () => {
          const p = store.getPaperById(btn.dataset.docxPaper);
          if (p) {
            global.AzharExport.downloadDocx(p);
            helpers.toast('Downloaded .DOCX file.', 'success');
          }
        };
      });
      root.querySelectorAll('[data-del-paper]').forEach((btn) => {
        btn.onclick = () => {
          const p = store.getPaperById(btn.dataset.delPaper);
          if (!p) return;
          helpers.confirmDialog(`Delete "${p.examTitle}"?`, 'This draft paper will be permanently removed.', () => {
            store.deletePaper(p.id);
            helpers.toast('Question paper deleted.', 'success');
            renderDashboard(root, helpers, options);
          });
        };
      });
    }
  }

  global.AzharDashboard = { renderDashboard };
})(window);
