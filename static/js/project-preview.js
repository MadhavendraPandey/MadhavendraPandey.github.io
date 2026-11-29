// A fixed, illustrative sample of PreSend's review flow. No input is scanned.
export function initProjectPreviews() {
  document.querySelectorAll('[data-presend-preview]').forEach(preview => {
    const action = preview.querySelector('[data-sample-action]');
    const original = preview.querySelector('[data-sample-original]');
    const safe = preview.querySelector('[data-sample-safe]');
    const title = preview.querySelector('[data-sample-title]');
    const status = preview.querySelector('[data-sample-status]');
    const step = preview.querySelector('[data-sample-step]');
    let state = 0;
    const states = [
      ['A pause before it leaves.', 'Keep the useful context. Take a second look at the personal details.', 'Review sample', 'Original message'],
      ['A little too personal.', 'This example includes a name and contact address. Replace them while keeping the request useful.', 'Use safe example', 'Details highlighted'],
      ['Same request. Fewer details.', 'The sample now uses placeholders for the name and contact address.', 'Try again', 'Safe example']
    ];
    preview.querySelector('[data-sample-controls]').hidden = false;
    action.addEventListener('click', () => {
      state = (state + 1) % states.length;
      preview.dataset.state = String(state);
      original.hidden = state === 2;
      safe.hidden = state !== 2;
      [title.textContent, status.textContent, action.textContent, step.textContent] = states[state];
    });
  });
}
