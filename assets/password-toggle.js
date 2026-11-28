document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-password-toggle]');
  if (!button) return;

  const input = button.parentElement.querySelector('input');
  if (!input) return;

  const showingPassword = input.type === 'password';
  input.type = showingPassword ? 'text' : 'password';
  button.setAttribute('aria-label', showingPassword ? 'Hide password' : 'Show password');
  button.setAttribute('title', showingPassword ? 'Hide password' : 'Show password');
  button.innerHTML = showingPassword
    ? '<svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.7 10.7 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1.1-1.3 2.4-2.5 3.5M6.2 6.2C4.3 7.5 3 9.5 2.5 12c.5 1.4 1.6 3.1 3.6 4.6A10.5 10.5 0 0012 19c1.2 0 2.3-.2 3.3-.6" /></svg>'
    : '<svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></svg>';
});
