(function (global) {
  'use strict';

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderAdminUsersPanel(root, helpers) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const state = store.getState();
    const uiLang = store.getUiLang();
    const t = (k) => i18n.t(k, uiLang);

    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3>${esc(t('userManagement'))}</h3>
            <p class="muted small">Create/edit faculty, HoD, and Admin accounts; activate or deactivate logins; and assign departments and subjects.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-new-user">+ Add User Account</button>
        </div>
        <div class="card-body">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Assigned Subjects</th>
                  <th>Account Status</th>
                  <th>${esc(t('actions'))}</th>
                </tr>
              </thead>
              <tbody>
                ${state.users.map((u) => {
                  const dept = store.getDepartmentById(u.departmentId);
                  const subjNames = (u.assignedSubjectIds || [])
                    .map((sid) => store.getSubjectById(sid))
                    .filter(Boolean)
                    .map((s) => s.code);
                  return `<tr>
                    <td><strong>${esc(u.name)}</strong></td>
                    <td>${esc(u.email)}</td>
                    <td><span class="badge badge-role">${esc(u.role.toUpperCase())}</span></td>
                    <td>${esc(dept ? dept.name : (u.role === 'admin' ? 'All Departments' : '-'))}</td>
                    <td>${subjNames.length ? esc(subjNames.join(', ')) : '<span class="muted small">None</span>'}</td>
                    <td>
                      <span class="badge ${u.active ? 'badge-approved' : 'badge-danger'}">
                        ${u.active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      <div class="flex gap-1">
                        <button type="button" class="btn btn-secondary btn-sm" data-edit-user="${esc(u.id)}">${esc(t('edit'))}</button>
                        <button type="button" class="btn ${u.active ? 'btn-warning' : 'btn-success'} btn-sm" data-toggle-user="${esc(u.id)}">
                          ${u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>

          <div class="paper-cards-mobile">
            ${state.users.map((u) => {
              const dept = store.getDepartmentById(u.departmentId);
              return `<div class="paper-mobile-card">
                <div class="flex justify-between items-center gap-2">
                  <strong>${esc(u.name)}</strong>
                  <span class="badge ${u.active ? 'badge-approved' : 'badge-danger'}">${u.active ? 'Active' : 'Deactivated'}</span>
                </div>
                <div class="small muted">${esc(u.email)} • ${esc(u.role.toUpperCase())}</div>
                <div class="small">Dept: ${esc(dept ? dept.name : '-')}</div>
                <div class="flex gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" data-edit-user="${esc(u.id)}">${esc(t('edit'))}</button>
                  <button type="button" class="btn ${u.active ? 'btn-warning' : 'btn-success'} btn-sm" data-toggle-user="${esc(u.id)}">${u.active ? 'Deactivate' : 'Activate'}</button>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="form-grid-2">
        <!-- Departments Card -->
        <div class="card">
          <div class="card-header">
            <h3>Departments (${state.departments.length})</h3>
          </div>
          <div class="card-body flex-col gap-3">
            <div class="flex-col gap-2">
              ${state.departments.map((d) => `
                <div class="flex items-center justify-between" style="padding:0.45rem 0.65rem;border:1px solid var(--border-color);border-radius:6px;">
                  <span><strong>${esc(d.code)}</strong> — ${esc(d.name)}</span>
                </div>
              `).join('')}
            </div>
            <form id="form-add-dept" class="flex gap-2 wrap">
              <input id="new-dept-code" class="input" placeholder="Code (e.g. QUR)" style="max-width:110px;" required />
              <input id="new-dept-name" class="input" placeholder="Department name..." style="flex:1;min-width:150px;" required />
              <button type="submit" class="btn btn-secondary btn-sm">+ Add</button>
            </form>
          </div>
        </div>

        <!-- Subjects Card -->
        <div class="card">
          <div class="card-header">
            <h3>Subjects (${state.subjects.length})</h3>
          </div>
          <div class="card-body flex-col gap-3">
            <div class="flex-col gap-2" style="max-height:220px;overflow-y:auto;">
              ${state.subjects.map((s) => {
                const d = store.getDepartmentById(s.departmentId);
                return `<div class="flex items-center justify-between gap-2" style="padding:0.45rem 0.65rem;border:1px solid var(--border-color);border-radius:6px;">
                  <div>
                    <strong>${esc(s.code)}</strong> — ${esc(s.name)}
                    <div class="small muted">${esc(d ? d.name : '')} • ${esc(i18n.getLangMeta(s.defaultLanguage).name)}</div>
                  </div>
                </div>`;
              }).join('')}
            </div>
            <form id="form-add-subj" class="flex-col gap-2">
              <div class="flex gap-2 wrap">
                <input id="new-subj-code" class="input" placeholder="Code (e.g. AIS-302)" style="max-width:130px;" required />
                <input id="new-subj-name" class="input" placeholder="Subject name..." style="flex:1;min-width:160px;" required />
              </div>
              <div class="flex gap-2 wrap">
                <select id="new-subj-dept" class="select" style="flex:1;">
                  ${state.departments.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}
                </select>
                <select id="new-subj-lang" class="select" style="width:auto;">
                  ${Object.values(i18n.LANG_META).map((m) => `<option value="${m.code}">${esc(m.name)}</option>`).join('')}
                </select>
                <button type="submit" class="btn btn-secondary btn-sm">+ Add Subject</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btn-new-user').onclick = () => openUserModal(null, helpers, () => renderAdminUsersPanel(root, helpers));

    root.querySelectorAll('[data-edit-user]').forEach((btn) => {
      btn.onclick = () => {
        const u = store.getUserById(btn.dataset.editUser);
        if (u) openUserModal(u, helpers, () => renderAdminUsersPanel(root, helpers));
      };
    });

    root.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.onclick = () => {
        const res = store.toggleUserActive(btn.dataset.toggleUser);
        if (!res.ok) {
          helpers.toast(res.error, 'error');
        } else {
          helpers.toast('Account status updated.', 'success');
          renderAdminUsersPanel(root, helpers);
        }
      };
    });

    root.querySelector('#form-add-dept').onsubmit = (e) => {
      e.preventDefault();
      const code = root.querySelector('#new-dept-code').value;
      const name = root.querySelector('#new-dept-name').value;
      const res = store.addDepartment(name, code);
      if (!res.ok) return helpers.toast(res.error, 'error');
      helpers.toast('Department added.', 'success');
      renderAdminUsersPanel(root, helpers);
    };

    root.querySelector('#form-add-subj').onsubmit = (e) => {
      e.preventDefault();
      const code = root.querySelector('#new-subj-code').value;
      const name = root.querySelector('#new-subj-name').value;
      const deptId = root.querySelector('#new-subj-dept').value;
      const lang = root.querySelector('#new-subj-lang').value;
      const res = store.addSubject(code, name, deptId, lang);
      if (!res.ok) return helpers.toast(res.error, 'error');
      helpers.toast('Subject added.', 'success');
      renderAdminUsersPanel(root, helpers);
    };
  }

  function openUserModal(existingUser, helpers, onSaved) {
    const store = global.AzharStore;
    const state = store.getState();
    const isEdit = Boolean(existingUser);
    const assignedSet = new Set((existingUser && existingUser.assignedSubjectIds) || []);

    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-dialog" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${isEdit ? 'Edit User Account' : 'Create User Account'}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="modal-close-x">✕</button>
          </div>
          <form id="user-modal-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="field">
                  <label for="um-name">Full Name</label>
                  <input id="um-name" class="input" required value="${esc(existingUser ? existingUser.name : '')}" />
                </div>
                <div class="field">
                  <label for="um-email">Email Address</label>
                  <input id="um-email" type="email" class="input" required value="${esc(existingUser ? existingUser.email : '')}" />
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="um-role">Role</label>
                  <select id="um-role" class="select">
                    <option value="teacher" ${existingUser && existingUser.role === 'teacher' ? 'selected' : ''}>Teacher (Faculty)</option>
                    <option value="hod" ${existingUser && existingUser.role === 'hod' ? 'selected' : ''}>HoD (Head of Department)</option>
                    <option value="admin" ${existingUser && existingUser.role === 'admin' ? 'selected' : ''}>Admin (Exam Controller)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="um-dept">Department</label>
                  <select id="um-dept" class="select">
                    <option value="">— None / All —</option>
                    ${state.departments.map((d) => `<option value="${esc(d.id)}" ${existingUser && existingUser.departmentId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="um-pass">${isEdit ? 'New Password (leave blank to keep)' : 'Initial Password'}</label>
                  <input id="um-pass" type="text" class="input" ${isEdit ? '' : 'required'} placeholder="${isEdit ? 'Unchanged' : 'e.g. teacher123'}" />
                </div>
                <div class="field">
                  <label for="um-active">Account Status</label>
                  <select id="um-active" class="select">
                    <option value="true" ${!existingUser || existingUser.active ? 'selected' : ''}>Active</option>
                    <option value="false" ${existingUser && !existingUser.active ? 'selected' : ''}>Deactivated</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label>Assigned Subjects</label>
                <div style="max-height:160px;overflow-y:auto;border:1px solid var(--border-color);border-radius:6px;padding:0.6rem;display:flex;flex-direction:column;gap:0.4rem;">
                  ${state.subjects.map((s) => `
                    <label style="display:flex;align-items:center;gap:0.5rem;font-weight:500;cursor:pointer;">
                      <input type="checkbox" class="um-subj-cb" value="${esc(s.id)}" ${assignedSet.has(s.id) ? 'checked' : ''} />
                      <span><strong>${esc(s.code)}</strong> — ${esc(s.name)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="um-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Create Account'}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelector('#modal-close-x').onclick = close;
    modalRoot.querySelector('#um-cancel').onclick = close;

    modalRoot.querySelector('#user-modal-form').onsubmit = (e) => {
      e.preventDefault();
      const assignedSubjectIds = Array.from(modalRoot.querySelectorAll('.um-subj-cb:checked')).map((cb) => cb.value);
      const res = store.upsertUser({
        id: existingUser ? existingUser.id : null,
        name: modalRoot.querySelector('#um-name').value,
        email: modalRoot.querySelector('#um-email').value,
        role: modalRoot.querySelector('#um-role').value,
        departmentId: modalRoot.querySelector('#um-dept').value,
        password: modalRoot.querySelector('#um-pass').value,
        active: modalRoot.querySelector('#um-active').value === 'true',
        assignedSubjectIds
      });
      if (!res.ok) {
        helpers.toast(res.error, 'error');
        return;
      }
      close();
      helpers.toast(isEdit ? 'User updated.' : 'User account created.', 'success');
      if (onSaved) onSaved();
    };
  }

  function renderExportCenter(root, helpers) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const papers = store.getState().papers;
    const uiLang = store.getUiLang();
    const t = (k) => i18n.t(k, uiLang);

    let onlyApproved = false;

    function draw() {
      const list = onlyApproved ? papers.filter((p) => p.status === 'approved') : papers;
      root.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3>${esc(t('exportCenter'))}</h3>
              <p class="muted small">Download formatted question papers in PDF, genuine Word (.DOCX), and .DOC formats with full Arabic, Urdu, Malayalam, and English script support.</p>
            </div>
            <div class="flex items-center gap-2 wrap">
              <label class="flex items-center gap-1 small" style="cursor:pointer;">
                <input type="checkbox" id="chk-approved-only" ${onlyApproved ? 'checked' : ''} />
                Approved papers only
              </label>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-json-backup">Export JSON Backup</button>
            </div>
          </div>
          <div class="card-body">
            ${list.length ? `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>${esc(t('examTitle'))}</th>
                      <th>${esc(t('subject'))}</th>
                      <th>${esc(t('primaryLanguage'))}</th>
                      <th>${esc(t('marks'))}</th>
                      <th>${esc(t('status'))}</th>
                      <th>Export Formats</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${list.map((p) => {
                      const subj = store.getSubjectById(p.subjectId);
                      const langMeta = i18n.getLangMeta(p.language);
                      return `<tr>
                        <td><strong>${esc(p.examTitle)}</strong><div class="small muted">${esc(p.academicTerm)}</div></td>
                        <td>${esc(subj ? `${subj.code} — ${subj.name}` : '-')}</td>
                        <td>${esc(langMeta.name)} (${langMeta.dir.toUpperCase()})</td>
                        <td>${store.calculatePaperMarks(p)}</td>
                        <td><span class="badge badge-${p.status === 'approved' ? 'approved' : p.status === 'revision' ? 'revision' : p.status === 'submitted' ? 'submitted' : 'draft'}">${esc(p.status)}</span></td>
                        <td>
                          <div class="flex gap-1 wrap">
                            <button type="button" class="btn btn-accent btn-sm" data-exp-pdf="${esc(p.id)}">PDF</button>
                            <button type="button" class="btn btn-primary btn-sm" data-exp-docx="${esc(p.id)}">.DOCX</button>
                            <button type="button" class="btn btn-secondary btn-sm" data-exp-doc="${esc(p.id)}">.DOC</button>
                            <button type="button" class="btn btn-ghost btn-sm" data-open-paper="${esc(p.id)}">${esc(t('preview'))}</button>
                          </div>
                        </td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
              <div class="paper-cards-mobile">
                ${list.map((p) => {
                  const subj = store.getSubjectById(p.subjectId);
                  return `<div class="paper-mobile-card">
                    <strong>${esc(p.examTitle)}</strong>
                    <div class="small muted">${esc(subj ? `${subj.code} — ${subj.name}` : '-')}</div>
                    <div class="flex gap-2 wrap">
                      <button type="button" class="btn btn-accent btn-sm" data-exp-pdf="${esc(p.id)}">PDF</button>
                      <button type="button" class="btn btn-primary btn-sm" data-exp-docx="${esc(p.id)}">.DOCX</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-exp-doc="${esc(p.id)}">.DOC</button>
                    </div>
                  </div>`;
                }).join('')}
              </div>
            ` : `<div class="empty-state"><p>${esc(t('emptyPapers'))}</p></div>`}
          </div>
        </div>
      `;

      root.querySelector('#chk-approved-only').onchange = (e) => {
        onlyApproved = e.target.checked;
        draw();
      };
      root.querySelector('#btn-json-backup').onclick = () => {
        store.exportBackupJson();
        helpers.toast('Exported JSON state backup.', 'success');
      };
      root.querySelectorAll('[data-exp-pdf]').forEach((btn) => {
        btn.onclick = () => {
          const p = store.getPaperById(btn.dataset.expPdf);
          if (p) global.AzharExport.exportPdf(p);
        };
      });
      root.querySelectorAll('[data-exp-docx]').forEach((btn) => {
        btn.onclick = () => {
          const p = store.getPaperById(btn.dataset.expDocx);
          if (p) {
            global.AzharExport.downloadDocx(p);
            helpers.toast('Downloaded .DOCX file.', 'success');
          }
        };
      });
      root.querySelectorAll('[data-exp-doc]').forEach((btn) => {
        btn.onclick = () => {
          const p = store.getPaperById(btn.dataset.expDoc);
          if (p) {
            global.AzharExport.downloadDoc(p);
            helpers.toast('Downloaded .DOC file.', 'success');
          }
        };
      });
      root.querySelectorAll('[data-open-paper]').forEach((btn) => {
        btn.onclick = () => helpers.openPaper(btn.dataset.openPaper);
      });
    }

    draw();
  }

  global.AzharAdminPanel = {
    renderAdminUsersPanel,
    renderExportCenter
  };
})(window);
