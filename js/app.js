(function (global) {
  'use strict';

  const router = {
    route: 'dashboard', // 'dashboard' | 'subjects' | 'builder' | 'users' | 'exports'
    paperId: null,
    mobileNavOpen: false
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(message, type = 'info') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function alertList(title, items) {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-dialog" role="alertdialog" aria-modal="true">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="al-close">✕</button>
          </div>
          <div class="modal-body">
            <ul style="margin:0;padding-inline-start:1.25rem;display:flex;flex-direction:column;gap:0.35rem;color:var(--danger-ink);">
              ${items.map((it) => `<li>${esc(it)}</li>`).join('')}
            </ul>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" id="al-ok">OK</button>
          </div>
        </div>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelector('#al-close').onclick = close;
    modalRoot.querySelector('#al-ok').onclick = close;
  }

  function confirmDialog(title, message, onConfirm) {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-dialog" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="cf-close">✕</button>
          </div>
          <div class="modal-body">
            <p>${esc(message)}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cf-cancel">Cancel</button>
            <button type="button" class="btn btn-danger" id="cf-confirm">Confirm</button>
          </div>
        </div>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelector('#cf-close').onclick = close;
    modalRoot.querySelector('#cf-cancel').onclick = close;
    modalRoot.querySelector('#cf-confirm').onclick = () => {
      close();
      onConfirm();
    };
  }

  function promptComment({ title, label, required = false, confirmLabel = 'Confirm', onConfirm }) {
    const modalRoot = document.getElementById('modal-root');
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-dialog" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="pc-close">✕</button>
          </div>
          <form id="pc-form">
            <div class="modal-body">
              <div class="field">
                <label for="pc-text">${esc(label)}</label>
                <textarea id="pc-text" rows="3" class="textarea" ${required ? 'required' : ''} placeholder="Write your note here..."></textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="pc-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">${esc(confirmLabel)}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelector('#pc-close').onclick = close;
    modalRoot.querySelector('#pc-cancel').onclick = close;
    modalRoot.querySelector('#pc-form').onsubmit = (e) => {
      e.preventDefault();
      const val = modalRoot.querySelector('#pc-text').value;
      close();
      onConfirm(val);
    };
  }

  const helpers = {
    toast,
    alertList,
    confirmDialog,
    promptComment,
    navigate: (route) => {
      router.route = route;
      router.paperId = null;
      router.mobileNavOpen = false;
      render();
    },
    openPaper: (paperId) => {
      router.route = 'builder';
      router.paperId = paperId;
      router.mobileNavOpen = false;
      render();
    }
  };

  function renderLanguageSwitcherHtml(uiLang) {
    const i18n = global.AzharI18n;
    return `
      <div class="lang-switcher">
        <span class="small muted">${esc(i18n.t('uiLanguage', uiLang))}:</span>
        <select id="ui-lang-select" aria-label="UI Language">
          ${Object.values(i18n.LANG_META)
            .map((m) => `<option value="${m.code}" ${m.code === uiLang ? 'selected' : ''}>${esc(m.nativeName)} (${m.code.toUpperCase()})</option>`)
            .join('')}
        </select>
      </div>
    `;
  }

  function bindLanguageSwitcher(container) {
    const sel = container.querySelector('#ui-lang-select');
    if (sel) {
      sel.onchange = (e) => {
        global.AzharStore.setUiLang(e.target.value);
        render();
      };
    }
  }

  function renderLoginView(appEl) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const uiLang = store.getUiLang();
    const t = (k) => i18n.t(k, uiLang);
    const demoUsers = store.getState().users;

    appEl.innerHTML = `
      <div class="login-page">
        <section class="login-hero">
          <div class="brand-lockup">
            <div class="brand-crest">${global.AzharPaperPreview.boardCrestSvg(30)}</div>
            <div>
              <strong style="font-size:1.15rem;display:block;">${esc(t('boardName'))}</strong>
              <span style="font-size:0.85rem;color:rgba(255,255,255,0.78);">${esc(t('boardNameArabic'))}</span>
            </div>
          </div>

          <div class="login-hero-content">
            <h1>${esc(t('loginHeroTitle'))}</h1>
            <p>${esc(t('loginHeroDesc'))}</p>
            <div class="script-pills">
              <span class="script-pill script-ar" dir="rtl">العربية (RTL)</span>
              <span class="script-pill script-ur" dir="rtl">اردو (RTL)</span>
              <span class="script-pill script-ml" dir="ltr">മലയാളം (LTR)</span>
              <span class="script-pill">English (LTR)</span>
            </div>
          </div>

          <div class="small" style="color:rgba(255,255,255,0.7);position:relative;z-index:1;">
            Azhar Exam Board • Role-Based Authoring, Proofreading & Export System
          </div>
        </section>

        <section class="login-panel">
          <div class="login-card">
            <div class="flex items-center justify-between gap-2 wrap">
              <div>
                <h2 style="font-size:1.3rem;">${esc(t('signIn'))}</h2>
                <p class="muted small">${esc(t('boardTagline'))}</p>
              </div>
              ${renderLanguageSwitcherHtml(uiLang)}
            </div>

            <form id="login-form" class="flex-col gap-3">
              <div class="field">
                <label for="login-email">${esc(t('emailOrUsername'))}</label>
                <input id="login-email" type="email" class="input" required placeholder="e.g. ahmad@azharboard.edu" />
              </div>
              <div class="field">
                <label for="login-password">${esc(t('password'))}</label>
                <input id="login-password" type="password" class="input" required placeholder="••••••••" />
              </div>
              <div id="login-error" class="error-text" style="display:none;"></div>
              <button type="submit" class="btn btn-primary w-full">${esc(t('signIn'))}</button>
            </form>

            <div style="border-top:1px solid var(--border-color);padding-top:1rem;">
              <div class="small muted" style="font-weight:700;margin-bottom:0.55rem;">${esc(t('quickDemoLogin'))}</div>
              <div class="demo-accounts-grid">
                ${demoUsers.map((u) => `
                  <button type="button" class="demo-btn" data-demo-uid="${esc(u.id)}" ${u.active ? '' : 'disabled'}>
                    <strong>${esc(u.name)}</strong>
                    <span>${esc(u.role.toUpperCase())} • ${esc(u.email)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    bindLanguageSwitcher(appEl);

    appEl.querySelector('#login-form').onsubmit = (e) => {
      e.preventDefault();
      const email = appEl.querySelector('#login-email').value;
      const pass = appEl.querySelector('#login-password').value;
      const res = store.login(email, pass);
      if (!res.ok) {
        const errEl = appEl.querySelector('#login-error');
        errEl.textContent = res.error;
        errEl.style.display = 'block';
        return;
      }
      router.route = 'dashboard';
      render();
    };

    appEl.querySelectorAll('[data-demo-uid]').forEach((btn) => {
      btn.onclick = () => {
        const res = store.loginDemo(btn.dataset.demoUid);
        if (!res.ok) {
          toast(res.error, 'error');
          return;
        }
        router.route = 'dashboard';
        render();
      };
    });
  }

  function renderAuthenticatedApp(appEl, user) {
    const store = global.AzharStore;
    const i18n = global.AzharI18n;
    const uiLang = store.getUiLang();
    const t = (k) => i18n.t(k, uiLang);
    const dept = store.getDepartmentById(user.departmentId);
    const visiblePapers = store.getVisiblePapersForUser(user);
    const pendingCount = visiblePapers.filter((p) => p.status === 'submitted').length;

    const roleLabel =
      user.role === 'admin' ? t('roleAdmin') :
      user.role === 'hod' ? t('roleHod') : t('roleTeacher');

    const initials = user.name.split(' ').slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

    const pageTitle =
      router.route === 'builder' ? t('questionPapers') :
      router.route === 'subjects' ? t('mySubjects') :
      router.route === 'users' ? t('userManagement') :
      router.route === 'exports' ? t('exportCenter') :
      t('dashboard');

    appEl.innerHTML = `
      <div class="app-layout">
        <div class="sidebar-backdrop ${router.mobileNavOpen ? 'open' : ''}" id="sidebar-backdrop"></div>
        <aside class="sidebar ${router.mobileNavOpen ? 'open' : ''}" id="sidebar">
          <div class="sidebar-header">
            <div class="sidebar-brand">
              <div class="brand-crest" style="width:38px;height:38px;">${global.AzharPaperPreview.boardCrestSvg(24)}</div>
              <div>
                <h2>${esc(t('boardName'))}</h2>
                <span>${esc(t('boardNameArabic'))}</span>
              </div>
            </div>
          </div>

          <nav class="sidebar-nav">
            <div class="nav-section-label">Workspace</div>
            <button type="button" class="nav-item ${router.route === 'dashboard' ? 'active' : ''}" data-nav="dashboard">
              <span class="nav-item-left">📋 ${esc(t('dashboard'))}</span>
              <span class="nav-count">${visiblePapers.length}</span>
            </button>

            ${user.role === 'teacher' ? `
              <button type="button" class="nav-item ${router.route === 'subjects' ? 'active' : ''}" data-nav="subjects">
                <span class="nav-item-left">📚 ${esc(t('mySubjects'))}</span>
                <span class="nav-count">${store.getAssignedSubjectsForUser(user).length}</span>
              </button>
            ` : ''}

            <button type="button" class="nav-item" id="nav-new-paper">
              <span class="nav-item-left">✍️ ${esc(t('newPaper'))}</span>
            </button>

            ${user.role === 'hod' ? `
              <div class="nav-section-label">Department Review</div>
              <div style="padding:0.4rem 0.85rem;font-size:0.82rem;color:#cbd5e1;">
                ${esc(dept ? dept.name : '')} • <strong>${pendingCount}</strong> pending
              </div>
            ` : ''}

            ${user.role === 'admin' ? `
              <div class="nav-section-label">Administration</div>
              <button type="button" class="nav-item ${router.route === 'users' ? 'active' : ''}" data-nav="users">
                <span class="nav-item-left">👥 ${esc(t('userManagement'))}</span>
              </button>
              <button type="button" class="nav-item ${router.route === 'exports' ? 'active' : ''}" data-nav="exports">
                <span class="nav-item-left">📄 ${esc(t('exportCenter'))}</span>
              </button>
            ` : ''}
          </nav>

          <div class="sidebar-footer">
            <div class="user-pill">
              <div class="user-avatar">${esc(initials)}</div>
              <div class="user-meta">
                <strong>${esc(user.name)}</strong>
                <span>${esc(roleLabel)}</span>
              </div>
            </div>
            <div class="flex gap-2">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-logout" style="flex:1;background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.2);">
                ${esc(t('signOut'))}
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-reset-demo" title="${esc(t('resetDemo'))}" style="background:rgba(255,255,255,0.08);color:#cbd5e1;border-color:rgba(255,255,255,0.16);">
                ↺
              </button>
            </div>
            <div class="small" style="color:#94a3b8;font-size:0.72rem;text-align:center;">
              Storage: ${store.isBackendAvailable() ? 'JSON Server + Local' : 'Browser Persistent'}
            </div>
          </div>
        </aside>

        <div class="main-area">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" class="btn btn-secondary btn-icon mobile-menu-btn" id="btn-mobile-menu" aria-label="Open Menu">☰</button>
              <div class="topbar-title">
                <h1>${esc(pageTitle)}</h1>
                <p>${esc(user.name)} • ${esc(roleLabel)}${dept ? ' • ' + esc(dept.name) : ''}</p>
              </div>
            </div>
            <div class="topbar-right">
              ${renderLanguageSwitcherHtml(uiLang)}
            </div>
          </header>

          <main class="workspace-content" id="workspace-root"></main>
        </div>
      </div>
    `;

    bindLanguageSwitcher(appEl);

    const toggleMobileNav = (open) => {
      router.mobileNavOpen = open;
      const sb = appEl.querySelector('#sidebar');
      const bd = appEl.querySelector('#sidebar-backdrop');
      if (sb) sb.classList.toggle('open', open);
      if (bd) bd.classList.toggle('open', open);
    };

    appEl.querySelector('#btn-mobile-menu').onclick = () => toggleMobileNav(!router.mobileNavOpen);
    appEl.querySelector('#sidebar-backdrop').onclick = () => toggleMobileNav(false);

    appEl.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.onclick = () => helpers.navigate(btn.dataset.nav);
    });

    appEl.querySelector('#nav-new-paper').onclick = () => {
      const assigned = store.getAssignedSubjectsForUser(user);
      if (user.role === 'teacher' && assigned.length === 0) {
        toast(t('emptySubjects'), 'warning');
        return;
      }
      const paper = store.createEmptyPaperForUser(user);
      helpers.openPaper(paper.id);
    };

    appEl.querySelector('#btn-logout').onclick = () => {
      store.logout();
      router.route = 'dashboard';
      router.paperId = null;
      render();
    };

    appEl.querySelector('#btn-reset-demo').onclick = () => {
      confirmDialog(t('resetDemo'), 'Restore default Azhar Exam Board departments, accounts, and multilingual sample papers?', () => {
        store.resetDemoData();
        toast('Demo data restored.', 'success');
        router.route = 'dashboard';
        router.paperId = null;
        render();
      });
    };

    const workspace = appEl.querySelector('#workspace-root');
    if (router.route === 'builder' && router.paperId) {
      global.AzharPaperBuilder.renderPaperBuilder(workspace, router.paperId, helpers);
    } else if (router.route === 'users' && user.role === 'admin') {
      global.AzharAdminPanel.renderAdminUsersPanel(workspace, helpers);
    } else if (router.route === 'exports' && user.role === 'admin') {
      global.AzharAdminPanel.renderExportCenter(workspace, helpers);
    } else if (router.route === 'subjects') {
      global.AzharDashboard.renderDashboard(workspace, helpers, { tab: 'subjects' });
    } else {
      global.AzharDashboard.renderDashboard(workspace, helpers);
    }
  }

  function render() {
    const appEl = document.getElementById('app');
    if (!appEl) return;
    const user = global.AzharStore.getCurrentUser();
    if (!user) {
      renderLoginView(appEl);
    } else {
      renderAuthenticatedApp(appEl, user);
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await global.AzharStore.init();
    render();
  });
})(window);
