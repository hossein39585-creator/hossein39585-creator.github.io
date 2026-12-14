/* Section-based CMS: each page area has its own editor and stable storage keys. */
(() => {
  'use strict';
  const STORE = 'nahavandSectionContentV1';
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const definitions = [
    {id:'topbar', title:'نوار بالای سایت', selector:'.topbar', fields:' .brand, .main-nav a, .header-cta'},
    {id:'home', title:'بخش آغازین نهاوند', selector:'#home', fields:'.eyebrow, h1, p, .gold-button, .hero-location'},
    {id:'intro', title:'معرفی کوتاه نهاوند', selector:'.intro-section', fields:'.eyebrow, h2, p'},
    {id:'stats', title:'آمار و اعداد سایت', selector:'.stats-strip', fields:'.stat strong, .stat span'},
    {id:'attractions', title:'بخش جاذبه‌ها و دسته‌بندی‌ها', selector:'#attractions', fields:'.section-heading .eyebrow, .section-heading h2, .section-heading p, .category-card .category-count, .category-card strong, .category-card small'},
    {id:'travel', title:'راهنمای سفر', selector:'#travel', fields:'.section-heading .eyebrow, .section-heading h2, .section-heading p, .info-card h3, .info-card p'},
    {id:'gallery', title:'گالری تصاویر', selector:'#gallery', fields:'.section-heading .eyebrow, .section-heading h2, .section-heading p'},
    {id:'about', title:'درباره نهاوند', selector:'#about', fields:'.eyebrow, h2, p, a'},
    {id:'sources', title:'منابع و مطالعه بیشتر', selector:'.sources-section', fields:'summary, li'},
    {id:'footer', title:'پاورقی سایت', selector:'.site-footer', fields:'a, p, small'}
  ];
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } };
  const write = data => localStorage.setItem(STORE, JSON.stringify(data));
  function collect(def) {
    const root = $(def.selector);
    if (!root) return [];
    return $$(def.fields.trim(), root).filter(el => !el.closest('.section-editor-modal,.section-edit-controls'));
  }
  function applySaved() {
    const data = read();
    definitions.forEach(def => {
      collect(def).forEach((el, i) => {
        const value = data[def.id]?.[i];
        if (typeof value === 'string') el.textContent = value;
      });
    });
  }
  function ensureControls() {
    if (!window.__nahavandAdminMode) return;
    definitions.forEach(def => {
      const root = $(def.selector);
      if (!root || root.querySelector(':scope > .section-edit-controls')) return;
      const bar = document.createElement('div');
      bar.className = 'section-edit-controls';
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = '✎ ویرایش این بخش';
      button.addEventListener('click', () => openEditor(def.id));
      bar.append(button);
      root.insertBefore(bar, root.firstChild);
    });
  }
  let modal;
  function closeEditor() { if (modal) modal.remove(); modal = null; }
  function openEditor(id) {
    if (!window.__nahavandAdminMode) { alert('ابتدا وارد حالت مدیریت شو.'); return; }
    const defs = id === 'all' ? definitions : definitions.filter(x => x.id === id);
    closeEditor();
    modal = document.createElement('div'); modal.className = 'section-editor-modal';
    const panel = document.createElement('div'); panel.className = 'section-editor-panel';
    const head = document.createElement('div'); head.className = 'section-editor-head';
    const title = document.createElement('h2'); title.textContent = id === 'all' ? 'ویرایش بخش‌های سایت' : defs[0]?.title || 'ویرایش بخش';
    const close = document.createElement('button'); close.type='button'; close.textContent='×'; close.setAttribute('aria-label','بستن'); close.onclick=closeEditor;
    head.append(title, close); panel.append(head);
    const form = document.createElement('form');
    const data = read();
    defs.forEach(def => {
      const section = document.createElement('section'); section.className='section-editor-group';
      const h = document.createElement('h3'); h.textContent=def.title; section.append(h);
      const els = collect(def);
      if (!els.length) { const p=document.createElement('p'); p.textContent='در این بخش متن قابل ویرایشی پیدا نشد.'; section.append(p); }
      els.forEach((el,i) => {
        const label=document.createElement('label'); label.className='section-editor-field';
        const caption=document.createElement('span');
        const tag=el.tagName.toLowerCase();
        caption.textContent = `${tag==='p'?'متن':tag==='h1'||tag==='h2'||tag==='h3'?'عنوان':tag==='a'?'متن پیوند':'نوشته'} ${i+1}`;
        const area=document.createElement('textarea'); area.rows=Math.max(2,Math.min(5,Math.ceil((el.textContent||'').length/65)));
        area.value = data[def.id]?.[i] ?? el.textContent.trim();
        area.dataset.section=def.id; area.dataset.index=String(i);
        label.append(caption,area); section.append(label);
      });
      form.append(section);
    });
    const actions=document.createElement('div'); actions.className='section-editor-actions';
    const cancel=document.createElement('button'); cancel.type='button'; cancel.textContent='انصراف'; cancel.onclick=closeEditor;
    const save=document.createElement('button'); save.type='submit'; save.textContent='ذخیره تغییرات';
    const reset=document.createElement('button'); reset.type='button'; reset.className='section-editor-reset'; reset.textContent='بازگردانی متن اولیه این بخش';
    reset.onclick=()=>{ if(!confirm('تغییرات ذخیره‌شده این بخش پاک شود؟')) return; defs.forEach(d=>delete data[d.id]); write(data); closeEditor(); location.reload(); };
    actions.append(reset,cancel,save); form.append(actions);
    form.addEventListener('submit',e=>{
      e.preventDefault(); const next=read();
      $$('textarea[data-section]',form).forEach(area=>{const key=area.dataset.section;next[key]=next[key]||{};next[key][Number(area.dataset.index)]=area.value;});
      write(next); closeEditor(); applySaved(); alert('تغییرات این بخش ذخیره شد.');
    });
    panel.append(form); modal.append(panel); modal.addEventListener('click',e=>{if(e.target===modal)closeEditor();}); document.body.append(modal);
  }
  window.openSectionEditor = openEditor;
  applySaved();
  const observer = new MutationObserver(() => ensureControls());
  observer.observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',e=>{ if(e.target.closest('#visitorEnter')) setTimeout(ensureControls,80); });
  ensureControls();
})();
