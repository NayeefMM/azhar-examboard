(function (global) {
  'use strict';

  let currentViewMode = window.innerWidth >= 1120 ? 'split' : 'editor';

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadgeHtml(status, uiLang) {
    const t = (k) => global.AzharI18n.t(k, uiLang);
    const map = {
      draft: { cls: 'badge-draft', label: t('statusDraft') },
      submitted: { cls: 'badge-submitted', label: t('statusSubmitted') },
      revision: { cls: 'badge-revision', label: t('statusRevision') },
      approved: { cls: 'badge-approved', label: t('statusApproved') }
    };
    const item = map[status] || map.draft;
    return `<span class="badge ${item.cls}">${esc(item.label)}</span>`;
  }

  function renderPaperBuilder(root, paperId, helpers) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const user = store.getCurrentUser();
    const uiLang = store.getUiLang();
    const t = (k) => i18n.t(k, uiLang);

    const original = store.getPaperById(paperId);
    if (!original) {
      root.innerHTML = `<div class="card card-body empty-state">
        <p>Question paper not found.</p>
        <button class="btn btn-primary" id="btn-notfound-back">${esc(t('backToDashboard'))}</button>
      </div>`;
      root.querySelector('#btn-notfound-back').onclick = () => helpers.navigate('dashboard');
      return;
    }

    let draft = store.clone(original);
    const canEdit = store.canEditPaper(user, draft);
    const canProofread = store.canProofreadPaper(user, draft);
    const canExport = store.canExportOfficial(user);
    let dirty = false;

    if (!canEdit && currentViewMode === 'editor') {
      currentViewMode = 'preview';
    }

    function refreshLivePreviewAndMarks() {
      const total = store.calculatePaperMarks(draft);
      const totalEl = root.querySelector('#builder-total-marks');
      if (totalEl) totalEl.textContent = `${t('totalMarks')}: ${total}`;

      (draft.sections || []).forEach((sec) => {
        const secMarksEl = root.querySelector(`[data-sec-marks="${sec.id}"]`);
        if (secMarksEl) secMarksEl.textContent = `${t('sectionMarks')}: ${store.calculateSectionMarks(sec)}`;
        (sec.questions || []).forEach((q) => {
          const qMarksInput = root.querySelector(`[data-q-marks-input="${q.id}"]`);
          if (qMarksInput && q.subQuestions && q.subQuestions.length > 0) {
            qMarksInput.value = store.calculateQuestionMarks(q);
          }
        });
      });

      const previewTarget = root.querySelector('#live-preview-sheet');
      if (previewTarget) {
        previewTarget.innerHTML = global.AzharPaperPreview.renderSheetHtml(draft);
      }

      const dirtyEl = root.querySelector('#dirty-indicator');
      if (dirtyEl) dirtyEl.style.display = dirty ? 'inline-flex' : 'none';
    }

    function markDirty() {
      dirty = true;
      refreshLivePreviewAndMarks();
    }

    function commitSave(showToast = true) {
      const saved = store.savePaper(draft, user);
      if (saved) {
        draft = store.clone(saved);
        dirty = false;
        refreshLivePreviewAndMarks();
        if (showToast) helpers.toast('Question paper saved.', 'success');
      }
    }

    function renderWorkspace() {
      const assignedSubjects = store.getAssignedSubjectsForUser(user);
      const allSubjects = store.getState().subjects;
      const selectableSubjects = user.role === 'teacher'
        ? allSubjects.filter((s) => assignedSubjects.some((a) => a.id === s.id) || s.id === draft.subjectId)
        : user.role === 'hod'
          ? allSubjects.filter((s) => s.departmentId === user.departmentId || s.id === draft.subjectId)
          : allSubjects;

      const paperScript = i18n.getScriptClass(draft.language);
      const paperDir = i18n.getLangDir(draft.language);

      const showEditor = currentViewMode === 'editor' || currentViewMode === 'split';
      const showPreview = currentViewMode === 'preview' || currentViewMode === 'split';

      root.innerHTML = `
        <div class="builder-toolbar">
          <div class="flex items-center gap-2 wrap">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-back-dash">← ${esc(t('backToDashboard'))}</button>
            ${statusBadgeHtml(draft.status, uiLang)}
            <span class="badge badge-gold" id="builder-total-marks">${esc(t('totalMarks'))}: ${store.calculatePaperMarks(draft)}</span>
            <span class="badge badge-revision" id="dirty-indicator" style="display:${dirty ? 'inline-flex' : 'none'};">Unsaved changes</span>
          </div>

          <div class="flex items-center gap-2 wrap">
            <div class="view-tabs" role="tablist">
              <button type="button" class="view-tab ${currentViewMode === 'editor' ? 'active' : ''}" data-mode="editor">${esc(t('modeEditor'))}</button>
              <button type="button" class="view-tab ${currentViewMode === 'split' ? 'active' : ''}" data-mode="split">${esc(t('modeSplit'))}</button>
              <button type="button" class="view-tab ${currentViewMode === 'preview' ? 'active' : ''}" data-mode="preview">${esc(t('modePreview'))}</button>
            </div>

            ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-save-draft">${esc(t('saveDraft'))}</button>` : ''}
            ${canEdit && (draft.status === 'draft' || draft.status === 'revision')
              ? `<button type="button" class="btn btn-primary btn-sm" id="btn-submit-paper">${esc(t('submitForProofreading'))}</button>`
              : ''}
            ${canProofread && draft.status !== 'approved'
              ? `<button type="button" class="btn btn-success btn-sm" id="btn-approve-paper">${esc(t('approvePaper'))}</button>`
              : ''}
            ${canProofread && draft.status !== 'revision' && draft.status !== 'draft'
              ? `<button type="button" class="btn btn-warning btn-sm" id="btn-return-paper">${esc(t('returnForRevision'))}</button>`
              : ''}
            ${canExport
              ? `<button type="button" class="btn btn-accent btn-sm" id="btn-export-pdf">${esc(t('exportPdf'))}</button>
                 <button type="button" class="btn btn-secondary btn-sm" id="btn-export-docx">${esc(t('exportDocx'))}</button>
                 <button type="button" class="btn btn-secondary btn-sm" id="btn-export-doc">${esc(t('exportDoc'))}</button>`
              : ''}
          </div>
        </div>

        ${!canEdit ? `<div class="review-note-box"><strong>Read-Only View:</strong> ${esc(t('readOnlyNotice'))}</div>` : ''}
        ${!canExport ? `<div class="small muted">${esc(t('adminOnlyExport'))}</div>` : ''}

        <div class="builder-workspace ${currentViewMode === 'split' ? 'mode-split' : ''}">
          ${showEditor ? `
          <div class="builder-pane" id="builder-editor-pane">
            <!-- Paper Metadata -->
            <div class="card">
              <div class="card-header">
                <h3>${esc(t('paperMetadata'))}</h3>
              </div>
              <div class="card-body flex-col gap-3">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="meta-exam-title">${esc(t('examTitle'))}</label>
                    <input id="meta-exam-title" class="input ${paperScript}" dir="${paperDir}" value="${esc(draft.examTitle)}" ${canEdit ? '' : 'disabled'} />
                  </div>
                  <div class="field">
                    <label for="meta-term">${esc(t('academicTerm'))}</label>
                    <input id="meta-term" class="input" value="${esc(draft.academicTerm)}" ${canEdit ? '' : 'disabled'} />
                  </div>
                </div>
                <div class="form-grid-3">
                  <div class="field">
                    <label for="meta-subject">${esc(t('subject'))}</label>
                    <select id="meta-subject" class="select" ${canEdit ? '' : 'disabled'}>
                      ${selectableSubjects
                        .map((s) => `<option value="${esc(s.id)}" ${s.id === draft.subjectId ? 'selected' : ''}>${esc(s.code)} — ${esc(s.name)}</option>`)
                        .join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label for="meta-language">${esc(t('primaryLanguage'))}</label>
                    <select id="meta-language" class="select" ${canEdit ? '' : 'disabled'}>
                      ${Object.values(i18n.LANG_META)
                        .map((m) => `<option value="${m.code}" ${m.code === draft.language ? 'selected' : ''}>${esc(m.name)} (${esc(m.nativeName)}) — ${m.dir.toUpperCase()}</option>`)
                        .join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label for="meta-duration">${esc(t('duration'))}</label>
                    <input id="meta-duration" class="input ${paperScript}" dir="${paperDir}" value="${esc(draft.duration)}" ${canEdit ? '' : 'disabled'} />
                  </div>
                </div>
                <div class="field">
                  <label for="meta-instructions">${esc(t('generalInstructions'))}</label>
                  <textarea id="meta-instructions" rows="2" class="textarea ${paperScript}" dir="${paperDir}" ${canEdit ? '' : 'disabled'}>${esc(draft.generalInstructions)}</textarea>
                </div>
              </div>
            </div>

            <!-- Sections Header -->
            <div class="flex items-center justify-between gap-2 wrap">
              <h3>${esc(t('sectionsTitle'))}</h3>
              ${canEdit ? `<button type="button" class="btn btn-primary btn-sm" id="btn-add-section">+ ${esc(t('addSection'))}</button>` : ''}
            </div>

            <div id="sections-container" class="flex-col gap-3"></div>

            <!-- Proofreading & Review History -->
            <div class="card">
              <div class="card-header">
                <h3>${esc(t('proofreadingNotes'))}</h3>
              </div>
              <div class="card-body flex-col gap-3">
                <div class="timeline-list">
                  ${(draft.reviewComments && draft.reviewComments.length)
                    ? draft.reviewComments.map((c) => `
                        <div class="timeline-item">
                          <div class="timeline-meta">
                            <span><strong>${esc(c.authorName)}</strong> (${esc(c.authorRole.toUpperCase())})</span>
                            <span>${new Date(c.createdAt).toLocaleString()}</span>
                          </div>
                          <div>${esc(c.text)}</div>
                        </div>
                      `).join('')
                    : '<p class="muted small">No proofreading comments posted yet.</p>'}
                </div>
                <div class="flex gap-2 wrap">
                  <input id="new-review-comment" class="input" style="flex:1;min-width:220px;" placeholder="${esc(t('reviewerCommentPlaceholder'))}" />
                  <button type="button" class="btn btn-secondary" id="btn-post-comment">${esc(t('postComment'))}</button>
                </div>
              </div>
            </div>
          </div>` : ''}

          ${showPreview ? `
          <div class="preview-pane">
            <div class="paper-sheet-container" id="live-preview-sheet">
              ${global.AzharPaperPreview.renderSheetHtml(draft)}
            </div>
          </div>` : ''}
        </div>
      `;

      // Bind Toolbar Events
      root.querySelector('#btn-back-dash').onclick = () => {
        if (dirty && canEdit) commitSave(false);
        helpers.navigate('dashboard');
      };

      root.querySelectorAll('.view-tab').forEach((btn) => {
        btn.onclick = () => {
          currentViewMode = btn.dataset.mode;
          renderWorkspace();
        };
      });

      const saveBtn = root.querySelector('#btn-save-draft');
      if (saveBtn) saveBtn.onclick = () => commitSave(true);

      const submitBtn = root.querySelector('#btn-submit-paper');
      if (submitBtn) {
        submitBtn.onclick = () => {
          commitSave(false);
          const check = store.validatePaperForSubmission(draft);
          if (!check.valid) {
            helpers.alertList('Cannot Submit Paper Yet', check.errors);
            return;
          }
          helpers.promptComment({
            title: t('submitForProofreading'),
            label: 'Submission note for HoD / Proofreader (optional)',
            confirmLabel: t('submitForProofreading'),
            onConfirm: (note) => {
              draft = store.clone(store.transitionPaperStatus(draft.id, 'submitted', note, user));
              dirty = false;
              helpers.toast('Paper submitted for proofreading.', 'success');
              renderWorkspace();
            }
          });
        };
      }

      const approveBtn = root.querySelector('#btn-approve-paper');
      if (approveBtn) {
        approveBtn.onclick = () => {
          commitSave(false);
          const check = store.validatePaperForSubmission(draft);
          if (!check.valid) {
            helpers.alertList('Paper Validation Errors', check.errors);
            return;
          }
          helpers.promptComment({
            title: t('approvePaper'),
            label: 'Approval note (optional)',
            confirmLabel: t('approvePaper'),
            onConfirm: (note) => {
              draft = store.clone(store.transitionPaperStatus(draft.id, 'approved', note, user));
              dirty = false;
              helpers.toast('Paper proofread and approved!', 'success');
              renderWorkspace();
            }
          });
        };
      }

      const returnBtn = root.querySelector('#btn-return-paper');
      if (returnBtn) {
        returnBtn.onclick = () => {
          commitSave(false);
          helpers.promptComment({
            title: t('returnForRevision'),
            label: 'Explain required revisions or corrections for the teacher:',
            required: true,
            confirmLabel: t('returnForRevision'),
            onConfirm: (note) => {
              draft = store.clone(store.transitionPaperStatus(draft.id, 'revision', note, user));
              dirty = false;
              helpers.toast('Paper returned to teacher for revision.', 'warning');
              renderWorkspace();
            }
          });
        };
      }

      if (canExport) {
        const pdfBtn = root.querySelector('#btn-export-pdf');
        const docxBtn = root.querySelector('#btn-export-docx');
        const docBtn = root.querySelector('#btn-export-doc');
        if (pdfBtn) pdfBtn.onclick = () => { commitSave(false); global.AzharExport.exportPdf(draft); };
        if (docxBtn) docxBtn.onclick = () => { commitSave(false); global.AzharExport.downloadDocx(draft); helpers.toast('Downloaded .DOCX file.', 'success'); };
        if (docBtn) docBtn.onclick = () => { commitSave(false); global.AzharExport.downloadDoc(draft); helpers.toast('Downloaded .DOC file.', 'success'); };
      }

      if (showEditor) {
        // Metadata bindings
        const titleInput = root.querySelector('#meta-exam-title');
        titleInput.oninput = (e) => { draft.examTitle = e.target.value; markDirty(); };

        const termInput = root.querySelector('#meta-term');
        termInput.oninput = (e) => { draft.academicTerm = e.target.value; markDirty(); };

        const subjSelect = root.querySelector('#meta-subject');
        subjSelect.onchange = (e) => {
          draft.subjectId = e.target.value;
          const sub = store.getSubjectById(draft.subjectId);
          if (sub) draft.departmentId = sub.departmentId;
          markDirty();
        };

        const langSelect = root.querySelector('#meta-language');
        langSelect.onchange = (e) => {
          draft.language = e.target.value;
          dirty = true;
          renderWorkspace();
        };

        const durInput = root.querySelector('#meta-duration');
        durInput.oninput = (e) => { draft.duration = e.target.value; markDirty(); };

        const instInput = root.querySelector('#meta-instructions');
        instInput.oninput = (e) => { draft.generalInstructions = e.target.value; markDirty(); };

        const addSecBtn = root.querySelector('#btn-add-section');
        if (addSecBtn) {
          addSecBtn.onclick = () => {
            const secLang = draft.language;
            draft.sections.push({
              id: store.uid('sec'),
              title: `Section ${String.fromCharCode(65 + draft.sections.length)}`,
              instructions: '',
              language: secLang,
              numberingStyle: secLang === 'ar' ? 'arabic' : 'numeric',
              questions: [
                {
                  id: store.uid('q'),
                  language: secLang,
                  dir: i18n.getLangDir(secLang),
                  marks: 5,
                  html: '',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                }
              ]
            });
            dirty = true;
            renderWorkspace();
          };
        }

        const postBtn = root.querySelector('#btn-post-comment');
        if (postBtn) {
          postBtn.onclick = () => {
            const cmtInput = root.querySelector('#new-review-comment');
            const txt = (cmtInput.value || '').trim();
            if (!txt) {
              helpers.toast('Please type a proofreading note first.', 'warning');
              return;
            }
            commitSave(false);
            draft = store.clone(store.addReviewComment(draft.id, txt, user));
            helpers.toast('Review note added.', 'success');
            renderWorkspace();
          };
        }

        renderSections();
      }
    }

    function renderSections() {
      const container = root.querySelector('#sections-container');
      if (!container) return;
      container.innerHTML = '';

      if (!draft.sections.length) {
        container.innerHTML = '<div class="card card-body empty-state"><p>No sections yet. Click "+ Add Section" to begin typing questions.</p></div>';
        return;
      }

      draft.sections.forEach((sec, sIdx) => {
        const secLang = sec.language || draft.language;
        const secDir = i18n.getLangDir(secLang);
        const secScript = i18n.getScriptClass(secLang);

        const secCard = document.createElement('div');
        secCard.className = 'section-card';
        secCard.innerHTML = `
          <div class="section-header">
            <div class="section-header-top">
              <div class="flex items-center gap-2 wrap" style="flex:1;min-width:220px;">
                <input class="input ${secScript}" dir="${secDir}" data-sec-title value="${esc(sec.title)}" placeholder="Section title..." ${canEdit ? '' : 'disabled'} style="font-weight:700;flex:1;min-width:180px;" />
                <span class="badge badge-role" data-sec-marks="${sec.id}">${esc(t('sectionMarks'))}: ${store.calculateSectionMarks(sec)}</span>
              </div>
              <div class="flex items-center gap-1 wrap">
                <select class="select" data-sec-lang ${canEdit ? '' : 'disabled'} style="width:auto;min-height:34px;font-size:0.82rem;" title="Section language">
                  ${Object.values(i18n.LANG_META).map((m) => `<option value="${m.code}" ${m.code === secLang ? 'selected' : ''}>${m.code.toUpperCase()} (${m.dir.toUpperCase()})</option>`).join('')}
                </select>
                <select class="select" data-sec-num ${canEdit ? '' : 'disabled'} style="width:auto;min-height:34px;font-size:0.82rem;" title="Numbering style">
                  <option value="numeric" ${sec.numberingStyle === 'numeric' ? 'selected' : ''}>1, 2, 3</option>
                  <option value="arabic" ${sec.numberingStyle === 'arabic' ? 'selected' : ''}>١, ٢, ٣</option>
                  <option value="roman" ${sec.numberingStyle === 'roman' ? 'selected' : ''}>I, II, III</option>
                </select>
                ${canEdit ? `
                  <button type="button" class="btn btn-secondary btn-sm btn-icon" data-sec-up title="Move section up" ${sIdx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="btn btn-secondary btn-sm btn-icon" data-sec-down title="Move section down" ${sIdx === draft.sections.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" data-sec-del title="Delete section">✕</button>
                ` : ''}
              </div>
            </div>
            <input class="input ${secScript}" dir="${secDir}" data-sec-inst value="${esc(sec.instructions || '')}" placeholder="Section instructions (e.g., Answer any 5 questions...)" ${canEdit ? '' : 'disabled'} style="min-height:34px;font-size:0.86rem;" />
          </div>
          <div class="section-questions" data-questions-list></div>
          ${canEdit ? `<div style="padding:0 1rem 1rem;"><button type="button" class="btn btn-secondary btn-sm" data-add-q>+ ${esc(t('addQuestion'))}</button></div>` : ''}
        `;

        secCard.querySelector('[data-sec-title]').oninput = (e) => { sec.title = e.target.value; markDirty(); };
        secCard.querySelector('[data-sec-inst]').oninput = (e) => { sec.instructions = e.target.value; markDirty(); };
        secCard.querySelector('[data-sec-lang]').onchange = (e) => {
          sec.language = e.target.value;
          dirty = true;
          renderWorkspace();
        };
        secCard.querySelector('[data-sec-num]').onchange = (e) => {
          sec.numberingStyle = e.target.value;
          markDirty();
        };

        if (canEdit) {
          secCard.querySelector('[data-sec-up]').onclick = () => {
            if (sIdx > 0) {
              const tmp = draft.sections[sIdx - 1];
              draft.sections[sIdx - 1] = sec;
              draft.sections[sIdx] = tmp;
              dirty = true;
              renderWorkspace();
            }
          };
          secCard.querySelector('[data-sec-down]').onclick = () => {
            if (sIdx < draft.sections.length - 1) {
              const tmp = draft.sections[sIdx + 1];
              draft.sections[sIdx + 1] = sec;
              draft.sections[sIdx] = tmp;
              dirty = true;
              renderWorkspace();
            }
          };
          secCard.querySelector('[data-sec-del]').onclick = () => {
            draft.sections.splice(sIdx, 1);
            dirty = true;
            renderWorkspace();
          };
          secCard.querySelector('[data-add-q]').onclick = () => {
            sec.questions.push({
              id: store.uid('q'),
              language: secLang,
              dir: i18n.getLangDir(secLang),
              marks: 5,
              html: '',
              proofStatus: 'clean',
              proofNote: '',
              subQuestions: []
            });
            dirty = true;
            renderWorkspace();
          };
        }

        const qList = secCard.querySelector('[data-questions-list]');
        (sec.questions || []).forEach((q, qIdx) => {
          const qLang = q.language || secLang;
          const qDir = q.dir || i18n.getLangDir(qLang);
          const hasSubs = q.subQuestions && q.subQuestions.length > 0;
          const qNum = global.AzharExport.formatNumber(qIdx + 1, sec.numberingStyle);
          const flagCls =
            q.proofStatus === 'check' ? 'flagged-check' :
            q.proofStatus === 'corrected' ? 'flagged-corrected' : '';

          const qCard = document.createElement('div');
          qCard.className = `question-card ${flagCls}`;
          qCard.innerHTML = `
            <div class="question-top">
              <div class="flex items-center gap-2 wrap">
                <span class="question-num-badge">Q${esc(qNum)}</span>
                <label class="small muted flex items-center gap-1">
                  ${esc(t('marks'))}:
                  <input type="number" min="0" max="200" class="input" data-q-marks-input="${q.id}" value="${store.calculateQuestionMarks(q)}" ${(!canEdit || hasSubs) ? 'disabled' : ''} style="width:74px;min-height:32px;padding:0.2rem 0.45rem;" />
                </label>
                <select class="select" data-q-flag ${(canEdit || canProofread) ? '' : 'disabled'} style="width:auto;min-height:32px;padding:0.2rem 0.45rem;font-size:0.8rem;" title="Proofreading flag">
                  <option value="clean" ${q.proofStatus === 'clean' ? 'selected' : ''}>✓ ${esc(t('flagClean'))}</option>
                  <option value="check" ${q.proofStatus === 'check' ? 'selected' : ''}>⚑ ${esc(t('flagCheck'))}</option>
                  <option value="corrected" ${q.proofStatus === 'corrected' ? 'selected' : ''}>✔ ${esc(t('flagCorrected'))}</option>
                </select>
              </div>
              <div class="flex items-center gap-1">
                ${canEdit ? `
                  <button type="button" class="btn btn-secondary btn-sm" data-add-subq>+ Sub</button>
                  <button type="button" class="btn btn-secondary btn-sm btn-icon" data-q-up ${qIdx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="btn btn-secondary btn-sm btn-icon" data-q-down ${qIdx === sec.questions.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="btn btn-danger btn-sm btn-icon" data-q-del>✕</button>
                ` : ''}
              </div>
            </div>
            <div data-q-editor></div>
            <div class="subquestions-list" data-subq-list style="display:${hasSubs ? 'flex' : 'none'};"></div>
            <input class="input" data-q-proof-note value="${esc(q.proofNote || '')}" placeholder="${esc(t('questionNotePlaceholder'))}" ${(canEdit || canProofread) ? '' : 'disabled'} style="min-height:32px;font-size:0.82rem;background:#fff;" />
          `;

          const marksEl = qCard.querySelector(`[data-q-marks-input="${q.id}"]`);
          marksEl.oninput = (e) => {
            q.marks = Math.max(0, Number(e.target.value) || 0);
            markDirty();
          };

          qCard.querySelector('[data-q-flag]').onchange = (e) => {
            q.proofStatus = e.target.value;
            dirty = true;
            renderWorkspace();
          };

          qCard.querySelector('[data-q-proof-note]').oninput = (e) => {
            q.proofNote = e.target.value;
            dirty = true;
            const dirtyEl = root.querySelector('#dirty-indicator');
            if (dirtyEl) dirtyEl.style.display = 'inline-flex';
          };

          if (canEdit) {
            qCard.querySelector('[data-q-up]').onclick = () => {
              if (qIdx > 0) {
                const tmp = sec.questions[qIdx - 1];
                sec.questions[qIdx - 1] = q;
                sec.questions[qIdx] = tmp;
                dirty = true;
                renderWorkspace();
              }
            };
            qCard.querySelector('[data-q-down]').onclick = () => {
              if (qIdx < sec.questions.length - 1) {
                const tmp = sec.questions[qIdx + 1];
                sec.questions[qIdx + 1] = q;
                sec.questions[qIdx] = tmp;
                dirty = true;
                renderWorkspace();
              }
            };
            qCard.querySelector('[data-q-del]').onclick = () => {
              sec.questions.splice(qIdx, 1);
              dirty = true;
              renderWorkspace();
            };
            qCard.querySelector('[data-add-subq]').onclick = () => {
              q.subQuestions = q.subQuestions || [];
              const arabicLetters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
              const label = qLang === 'ar'
                ? (arabicLetters[q.subQuestions.length] || String(q.subQuestions.length + 1))
                : String.fromCharCode(97 + q.subQuestions.length);
              q.subQuestions.push({
                id: store.uid('sq'),
                label,
                language: qLang,
                dir: qDir,
                marks: 2,
                html: ''
              });
              dirty = true;
              renderWorkspace();
            };
          }

          // Mount Rich Editor for Question
          global.AzharRichEditor.mountRichEditor(qCard.querySelector('[data-q-editor]'), {
            initialHtml: q.html,
            language: qLang,
            dir: qDir,
            readOnly: !canEdit,
            placeholder:
              qLang === 'ar' ? 'اكتب نص السؤال هنا...' :
              qLang === 'ur' ? 'یہاں سوال تحریر کریں...' :
              qLang === 'ml' ? 'ചോദ്യം ഇവിടെ ടൈപ്പ് ചെയ്യുക...' :
              'Type your question here...',
            onChange: (html) => {
              q.html = html;
              markDirty();
            },
            onLanguageChange: (newLang) => {
              q.language = newLang;
              q.dir = i18n.getLangDir(newLang);
              dirty = true;
              renderWorkspace();
            },
            onDirChange: (newDir) => {
              q.dir = newDir;
              dirty = true;
              renderWorkspace();
            }
          });

          // Render Sub-Questions
          const subContainer = qCard.querySelector('[data-subq-list]');
          (q.subQuestions || []).forEach((sq, sqIdx) => {
            const sqLang = sq.language || qLang;
            const sqDir = sq.dir || i18n.getLangDir(sqLang);
            const sqRow = document.createElement('div');
            sqRow.className = 'subquestion-row';
            sqRow.innerHTML = `
              <div class="flex items-center justify-between gap-2 wrap">
                <div class="flex items-center gap-2">
                  <input class="input" data-sq-label value="${esc(sq.label)}" ${canEdit ? '' : 'disabled'} style="width:58px;min-height:30px;padding:0.15rem 0.4rem;text-align:center;font-weight:700;" />
                  <label class="small muted flex items-center gap-1">
                    ${esc(t('marks'))}:
                    <input type="number" min="0" max="100" class="input" data-sq-marks value="${Number(sq.marks) || 0}" ${canEdit ? '' : 'disabled'} style="width:68px;min-height:30px;padding:0.15rem 0.4rem;" />
                  </label>
                </div>
                ${canEdit ? `<button type="button" class="btn btn-danger btn-sm btn-icon" data-sq-del>✕</button>` : ''}
              </div>
              <div data-sq-editor></div>
            `;

            sqRow.querySelector('[data-sq-label]').oninput = (e) => { sq.label = e.target.value; markDirty(); };
            sqRow.querySelector('[data-sq-marks]').oninput = (e) => {
              sq.marks = Math.max(0, Number(e.target.value) || 0);
              markDirty();
            };
            if (canEdit) {
              sqRow.querySelector('[data-sq-del]').onclick = () => {
                q.subQuestions.splice(sqIdx, 1);
                dirty = true;
                renderWorkspace();
              };
            }
            global.AzharRichEditor.mountRichEditor(sqRow.querySelector('[data-sq-editor]'), {
              initialHtml: sq.html,
              language: sqLang,
              dir: sqDir,
              readOnly: !canEdit,
              compact: true,
              placeholder: 'Type sub-question...',
              onChange: (html) => {
                sq.html = html;
                markDirty();
              },
              onLanguageChange: (newLang) => {
                sq.language = newLang;
                sq.dir = i18n.getLangDir(newLang);
                dirty = true;
                renderWorkspace();
              },
              onDirChange: (newDir) => {
                sq.dir = newDir;
                dirty = true;
                renderWorkspace();
              }
            });
            subContainer.appendChild(sqRow);
          });

          qList.appendChild(qCard);
        });

        container.appendChild(secCard);
      });
    }

    renderWorkspace();
  }

  global.AzharPaperBuilder = { renderPaperBuilder };
})(window);
