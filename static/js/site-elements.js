function initEngineeringLens() {
  const root = document.querySelector('[data-engineering-lens]');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[data-lens-tab]')];
  const panels = [...root.querySelectorAll('[data-lens-panel]')];
  const select = (index, focus = false) => {
    root.dataset.lensActive = tabs[index].dataset.lensTab;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
    if (focus) tabs[index].focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    });
  });
  panels.forEach(panel => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${panel.dataset.lensPanel}`);
    panel.tabIndex = 0;
  });
  select(0);
  root.dataset.enhanced = 'true';
  root.querySelector('[data-lens-tabs]').hidden = false;
}

function initProjectExplorer() {
  const tools = document.querySelector('[data-project-tools]');
  if (!tools) return;
  const entries = [...document.querySelectorAll('[data-project-search]')];
  const input = tools.querySelector('[data-project-search-input]');
  const filters = [...tools.querySelectorAll('[data-project-filter]')];
  const empty = document.querySelector('[data-project-empty]');
  const count = tools.querySelector('[data-project-count]');
  let status = '';
  const update = () => {
    const words = input.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    entries.forEach(entry => {
      const haystack = entry.dataset.projectSearch.toLocaleLowerCase();
      const match = (!status || entry.dataset.projectStatus === status)
        && words.every(word => haystack.includes(word));
      entry.hidden = !match;
      if (match) visible++;
    });
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter.dataset.projectFilter === status)));
    count.textContent = `${visible} of ${entries.length} projects`;
    empty.hidden = visible !== 0;
  };
  filters.forEach(filter => filter.addEventListener('click', () => {
    status = filter.dataset.projectFilter;
    update();
  }));
  input.addEventListener('input', update);
  document.querySelectorAll('[data-project-reset]').forEach(button => button.addEventListener('click', () => {
    status = '';
    input.value = '';
    update();
    input.focus();
  }));
  update();
  tools.hidden = false;
}

function initContactDraft() {
  const form = document.querySelector('[data-contact-draft]');
  if (!form) return;
  const topic = form.querySelector('[data-contact-topic]');
  const message = form.querySelector('[data-contact-message]');
  const button = form.querySelector('[data-contact-copy]');
  const status = form.querySelector('[data-contact-status]');
  form.addEventListener('input', () => {
    message.setCustomValidity('');
    status.textContent = '';
    button.textContent = 'Copy message';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = message.value.trim();
    if (!text) {
      message.setCustomValidity('Add a little context to your message.');
      message.reportValidity();
      return;
    }
    try {
      await navigator.clipboard.writeText(`Topic: ${topic.value}\n\n${text}`);
      status.textContent = 'Copied. Paste your draft into a conversation on GitHub or LinkedIn.';
      button.textContent = 'Copy again';
    } catch {
      message.focus();
      message.select();
      status.textContent = 'Your browser could not copy the draft. The message is selected; use your device’s Copy command.';
    }
  });
  form.parentElement.querySelector('[data-contact-fallback]').hidden = true;
  form.hidden = false;
}

export function initSiteElements() {
  initEngineeringLens();
  initProjectExplorer();
  initContactDraft();
}
