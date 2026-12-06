(function (global) {
  'use strict';

  function mountRichEditor(container, options) {
    const {
      initialHtml = '',
      language = 'en',
      dir = 'ltr',
      readOnly = false,
      compact = false,
      placeholder = 'Type question text here...',
      onChange,
      onLanguageChange,
      onDirChange
    } = options;

    const i18n = global.AzharI18n;
    const scriptClass = i18n.getScriptClass(language);

    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'rich-editor-wrap';

    if (!readOnly) {
      const toolbar = document.createElement('div');
      toolbar.className = 'rich-toolbar';

      const cmds = [
        { label: 'B', title: 'Bold', cmd: 'bold', style: 'font-weight:800;' },
        { label: 'I', title: 'Italic', cmd: 'italic', style: 'font-style:italic;' },
        { label: 'U', title: 'Underline', cmd: 'underline', style: 'text-decoration:underline;' },
        { divider: true },
        { label: '• List', title: 'Bulleted List', cmd: 'insertUnorderedList' },
        { label: '1. List', title: 'Numbered List', cmd: 'insertOrderedList' },
        { divider: true },
        { label: 'x₂', title: 'Subscript', cmd: 'subscript' },
        { label: 'x²', title: 'Superscript', cmd: 'superscript' },
        { divider: true },
        { label: 'RTL Span', title: 'Wrap selection as RTL span', action: 'inline-rtl' },
        { label: 'LTR Span', title: 'Wrap selection as LTR span', action: 'inline-ltr' }
      ];

      cmds.forEach((item) => {
        if (item.divider) {
          const d = document.createElement('span');
          d.className = 'rt-divider';
          toolbar.appendChild(d);
          return;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rt-btn';
        btn.title = item.title;
        if (item.style) btn.setAttribute('style', item.style);
        btn.textContent = item.label;
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault(); // Preserve editor selection
          surface.focus();
          if (item.cmd) {
            document.execCommand(item.cmd, false, null);
          } else if (item.action === 'inline-rtl' || item.action === 'inline-ltr') {
            wrapSelectionWithDir(surface, item.action === 'inline-rtl' ? 'rtl' : 'ltr');
          }
          if (onChange) onChange(global.AzharStore.sanitizeHtml(surface.innerHTML));
        });
        toolbar.appendChild(btn);
      });

      // Language & Direction controls inside toolbar
      if (onLanguageChange || onDirChange) {
        const spacer = document.createElement('span');
        spacer.className = 'rt-divider';
        toolbar.appendChild(spacer);
      }

      if (onLanguageChange) {
        const langSel = document.createElement('select');
        langSel.className = 'select';
        langSel.style.cssText = 'width:auto;min-height:28px;padding:0.1rem 0.4rem;font-size:0.78rem;';
        langSel.title = 'Question Script / Language';
        Object.values(i18n.LANG_META).forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m.code;
          opt.textContent = `${m.code.toUpperCase()} (${m.nativeName})`;
          if (m.code === language) opt.selected = true;
          langSel.appendChild(opt);
        });
        langSel.addEventListener('change', (e) => {
          onLanguageChange(e.target.value);
        });
        toolbar.appendChild(langSel);
      }

      if (onDirChange) {
        const dirBtn = document.createElement('button');
        dirBtn.type = 'button';
        dirBtn.className = 'rt-btn';
        dirBtn.title = 'Toggle Text Direction (RTL / LTR)';
        dirBtn.textContent = dir.toUpperCase();
        dirBtn.addEventListener('click', () => {
          onDirChange(dir === 'rtl' ? 'ltr' : 'rtl');
        });
        toolbar.appendChild(dirBtn);
      }

      wrap.appendChild(toolbar);
    }

    const surface = document.createElement('div');
    surface.className = `rich-surface ${scriptClass} ${compact ? 'sub-surface' : ''}`;
    surface.contentEditable = readOnly ? 'false' : 'true';
    surface.setAttribute('dir', dir);
    surface.setAttribute('lang', language);
    surface.setAttribute('data-placeholder', placeholder);
    surface.innerHTML = initialHtml || '';

    if (!readOnly) {
      surface.addEventListener('input', () => {
        if (onChange) onChange(global.AzharStore.sanitizeHtml(surface.innerHTML));
      });
      surface.addEventListener('paste', (e) => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData('text/plain');
        document.execCommand('insertText', false, text);
      });
    }

    wrap.appendChild(surface);
    container.appendChild(wrap);
  }

  function wrapSelectionWithDir(surface, targetDir) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!surface.contains(range.commonAncestorContainer)) return;

    const span = document.createElement('span');
    span.setAttribute('dir', targetDir);
    span.className = targetDir === 'rtl' ? 'script-ar' : 'script-en';

    if (range.collapsed) {
      span.textContent = targetDir === 'rtl' ? 'نص عربي' : 'English text';
      range.insertNode(span);
    } else {
      const contents = range.extractContents();
      span.appendChild(contents);
      range.insertNode(span);
    }
    sel.removeAllRanges();
    const after = document.createRange();
    after.setStartAfter(span);
    after.collapse(true);
    sel.addRange(after);
  }

  global.AzharRichEditor = { mountRichEditor };
})(window);
