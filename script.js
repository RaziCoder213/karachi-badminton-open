const tabs = document.querySelectorAll('.form-tab');
const forms = document.querySelectorAll('.interest-form');
const tierSelect = document.getElementById('tier-select');
const toast = document.getElementById('toast');

function activatePanel(panelId) {
  tabs.forEach(tab => {
    const active = tab.dataset.panel === panelId;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  forms.forEach(form => form.classList.toggle('active', form.id === (panelId === 'player-panel' ? 'player-form' : 'sponsor-form')));
}

tabs.forEach(tab => tab.addEventListener('click', () => activatePanel(tab.dataset.panel)));

document.querySelectorAll('[data-tier]').forEach(link => {
  link.addEventListener('click', () => {
    const tier = link.dataset.tier;
    const option = [...tierSelect.options].find(o => o.textContent.startsWith(tier));
    if (option) tierSelect.value = option.value;
    activatePanel('sponsor-panel');
  });
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 4200);
}

function formToObject(form) {
  const data = new FormData(form);
  const result = {};
  for (const [key, value] of data.entries()) result[key] = value;
  return result;
}

/*
  DEMO MODE:
  Form submissions are stored in this browser's localStorage only.
  They are NOT sent to the event organizer or a remote database.
  Connect a backend / Supabase / Formspree endpoint before publishing
  if you need to receive registrations from other people's devices.
*/
function saveLocalSubmission(type, payload) {
  const key = `karachi-open-${type}-interest`;
  const current = JSON.parse(localStorage.getItem(key) || '[]');
  current.push({ ...payload, submittedAt: new Date().toISOString() });
  localStorage.setItem(key, JSON.stringify(current));
}

function attachForm(formId, type, successMessage) {
  const form = document.getElementById(formId);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const message = form.querySelector('.form-message');
    if (!form.reportValidity()) return;
    const payload = formToObject(form);
    try {
      saveLocalSubmission(type, payload);
      message.textContent = successMessage + ' This demo currently saves the response only in this browser. Connect a backend before sharing the live page.';
      message.classList.add('show');
      form.reset();
      showToast('Thank you — your interest has been recorded in this demo.');
    } catch (error) {
      message.textContent = 'Your browser could not save this response. Please try again.';
      message.classList.add('show');
    }
  });
}

attachForm('player-form', 'players', 'Thanks for your interest in playing at Karachi Open.');
attachForm('sponsor-form', 'sponsors', 'Thanks for your sponsorship enquiry. We appreciate your support.');

document.getElementById('year').textContent = new Date().getFullYear();

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.desktop-nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));
