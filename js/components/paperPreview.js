(function (global) {
  'use strict';

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function boardCrestSvg(size = 40) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 4L41 11V24C41 34.4 33.7 42.1 24 45C14.3 42.1 7 34.4 7 24V11L24 4Z" fill="#0f5132" stroke="#d4a23c" stroke-width="2.2"/>
      <path d="M15 20.5C18.5 18.8 21.5 19.3 24 21C26.5 19.3 29.5 18.8 33 20.5V31.5C29.5 29.8 26.5 30.3 24 32C21.5 30.3 18.5 29.8 15 31.5V20.5Z" fill="#ffffff" fill-opacity="0.94"/>
      <path d="M24 21V32" stroke="#0f5132" stroke-width="1.8"/>
      <circle cx="24" cy="14" r="2.5" fill="#d4a23c"/>
    </svg>`;
  }

  function renderSheetHtml(paper, options = {}) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const uiLang = i18n.getLangMeta(paper.language).code;
    const paperDir = i18n.getLangDir(uiLang);
    const paperScript = i18n.getScriptClass(uiLang);
    const dept = store.getDepartmentById(paper.departmentId);
    const subj = store.getSubjectById(paper.subjectId);
    const totalMarks = store.calculatePaperMarks(paper);
    const showWatermark = !options.forExport && paper.status !== 'approved';

    const watermarkText =
      paper.status === 'draft' ? 'DRAFT' :
      paper.status === 'submitted' ? 'FOR PROOFREADING' :
      paper.status === 'revision' ? 'NEEDS REVISION' : '';

    const sectionsHtml = (paper.sections || [])
      .map((sec, sIdx) => {
        const secLang = sec.language || paper.language;
        const secDir = i18n.getLangDir(secLang);
        const secScript = i18n.getScriptClass(secLang);
        const secMarks = store.calculateSectionMarks(sec);

        const questionsHtml = (sec.questions || [])
          .map((q, qIdx) => {
            const qLang = q.language || secLang;
            const qDir = q.dir || i18n.getLangDir(qLang);
            const qScript = i18n.getScriptClass(qLang);
            const qNum = global.AzharExport.formatNumber(qIdx + 1, sec.numberingStyle);
            const qMarks = store.calculateQuestionMarks(q);
            const bodyHtml = store.stripHtml(q.html)
              ? q.html
              : `<span style="color:#94a3b8;font-style:italic;">[Empty question ${qIdx + 1}]</span>`;

            const subHtml = (q.subQuestions || []).length
              ? `<div class="exam-subquestions">
                  ${q.subQuestions
                    .map((sq, sqIdx) => {
                      const sqLang = sq.language || qLang;
                      const sqDir = sq.dir || i18n.getLangDir(sqLang);
                      const sqScript = i18n.getScriptClass(sqLang);
                      const sqLabel = sq.label || String.fromCharCode(97 + sqIdx);
                      const sqBody = store.stripHtml(sq.html)
                        ? sq.html
                        : `<span style="color:#94a3b8;font-style:italic;">[Sub-question]</span>`;
                      return `<div class="exam-sub-row ${sqScript}" dir="${sqDir}" lang="${sqLang}">
                        <div class="exam-sub-main">
                          <span class="exam-q-num" style="min-width:1.4rem;">(${esc(sqLabel)})</span>
                          <div class="exam-q-body">${sqBody}</div>
                        </div>
                        <span class="exam-q-marks">[${Number(sq.marks) || 0}]</span>
                      </div>`;
                    })
                    .join('')}
                </div>`
              : '';

            return `<div class="exam-question-row ${qScript}" dir="${qDir}" lang="${qLang}">
              <div class="exam-question-main">
                <span class="exam-q-num">${esc(qNum)}.</span>
                <div class="exam-q-body">
                  <div>${bodyHtml}</div>
                  ${subHtml}
                </div>
              </div>
              <span class="exam-q-marks">[${qMarks}]</span>
            </div>`;
          })
          .join('');

        return `<section class="exam-section ${secScript}" dir="${secDir}" lang="${secLang}">
          <div class="exam-section-header">
            <div class="exam-section-title">${esc(sec.title || `Section ${sIdx + 1}`)}</div>
            <div class="exam-section-marks">${esc(i18n.t('marks', uiLang))}: ${secMarks}</div>
          </div>
          ${sec.instructions ? `<div class="exam-section-inst">${esc(sec.instructions)}</div>` : ''}
          ${questionsHtml || '<p class="muted small">No questions in this section.</p>'}
        </section>`;
      })
      .join('');

    return `<article class="exam-sheet ${paperScript}" dir="${paperDir}" lang="${uiLang}">
      ${showWatermark ? `<div class="exam-watermark">${esc(watermarkText)}</div>` : ''}
      <header class="exam-board-header" dir="ltr">
        <div class="exam-board-top">
          ${boardCrestSvg(38)}
          <div>
            <div class="exam-board-title">AZHAR EXAM BOARD</div>
            <div class="exam-board-title-ar" dir="rtl" lang="ar">مجلس امتحانات الأزهر</div>
          </div>
        </div>
        <div class="exam-subtitle ${paperScript}" dir="${paperDir}">${esc(paper.examTitle || 'Examination Paper')}</div>
      </header>

      <div class="exam-meta-grid">
        <div><strong>${esc(i18n.t('sheetSubject', uiLang))}:</strong> ${esc(subj ? `${subj.code} — ${subj.name}` : '-')}</div>
        <div><strong>${esc(i18n.t('sheetDepartment', uiLang))}:</strong> ${esc(dept ? dept.name : '-')}</div>
        <div><strong>${esc(i18n.t('sheetTerm', uiLang))}:</strong> ${esc(paper.academicTerm || '-')}</div>
        <div><strong>${esc(i18n.t('sheetDuration', uiLang))}:</strong> ${esc(paper.duration || '-')}</div>
        <div><strong>${esc(i18n.t('sheetMaxMarks', uiLang))}:</strong> ${totalMarks}</div>
        <div><strong>${esc(i18n.t('primaryLanguage', uiLang))}:</strong> ${esc(i18n.getLangMeta(paper.language).nativeName)}</div>
      </div>

      ${paper.generalInstructions
        ? `<div class="exam-instructions">
            <strong>${esc(i18n.t('sheetInstructions', uiLang))}:</strong> ${esc(paper.generalInstructions)}
          </div>`
        : ''}

      <div>
        ${sectionsHtml || '<p class="muted">Add a section to see formatted questions here.</p>'}
      </div>

      <footer class="exam-sheet-footer" dir="ltr">
        <span>Azhar Exam Board • Official Question Paper</span>
        <span>Total Marks: ${totalMarks}</span>
      </footer>
    </article>`;
  }

  global.AzharPaperPreview = {
    boardCrestSvg,
    renderSheetHtml
  };
})(window);
