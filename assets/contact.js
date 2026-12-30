// The contact page. $ and calm come from site.js. The page writes an email the visitor sends from their own address: nothing leaves the page by itself.
{
  const TO = 'support@aextilfederal.com', topics = [...$('#topics').children], days = [...$('#days').children], firm = $('#firm'), mail = $('#mail'), told = $('#told'), said = told.textContent;
  // subject, first line, what follows the company, the lines left open for the visitor to finish, and whether there is a meeting to arrange
  const KINDS = [
    ['Demo Request', 'I would like to arrange a walkthrough of Aextil Federal', ['What we do', 'Where we work', 'What we have won'], true],
    ['Pricing Request', 'I would like to request pricing for the Aextil Federal Platform', ['Companies or workspaces we manage', 'About our team'], true],
    ['Support', 'I need help with Aextil Federal', ['What I need help with'], false],
    ['Question', 'I have a question about Aextil Federal', ['My question'], false]];
  let at = 0, back;
  const safe = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  function letter() {
    const [subject, first, open, meet] = KINDS[at], name = firm.value.trim(), on = days.filter(d => d.getAttribute('aria-pressed') === 'true').map(d => d.getAttribute('aria-label'));
    const when = !meet || !on.length ? '' : on.length === 5 ? 'Any weekday' : on.length === 1 ? on[0] : on.slice(0, -1).join(', ') + ' or ' + on.at(-1);
    return { subject: 'Aextil Federal ' + subject, first, open, name, when };
  }
  const text = m => ['Hello,', '', m.first + '.', ...(m.name ? ['Company: ' + m.name] : []), ...(m.when ? ['Days that suit me: ' + m.when] : []), '', ...m.open.map(o => o + ': ')].join('\n');
  // A long company name makes the type a little smaller, so the whole email always shows
  function fit() { let z = 1; mail.style.setProperty('--z', z); while (mail.scrollHeight > mail.clientHeight && z > .6) mail.style.setProperty('--z', z -= .04); }
  function draw() {
    const m = letter(); $('#subject').textContent = m.subject;
    $('#body').innerHTML = `<div>Hello,</div><div></div><div>${m.first}.</div>` + (m.name ? `<div>Company: <mark>${safe(m.name)}</mark></div>` : '') + (m.when ? `<div>Days that suit me: <mark>${m.when}</mark></div>` : '') + '<div></div>' + m.open.map(o => `<div class="open">${o}:</div>`).join('');
    $('#send').href = `mailto:${TO}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(text(m))}`;
    fit(); clearTimeout(back); if (told.textContent !== said) told.textContent = said;
  }
  function pick(i, still) {
    at = i; topics.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#when').classList.toggle('off', !KINDS[i][3]); draw();
    if (!still && !calm.matches) mail.animate([{ opacity: .2, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
  topics.forEach((b, i) => b.addEventListener('click', () => { if (i !== at) pick(i); }));
  days.forEach(d => d.addEventListener('click', () => { d.setAttribute('aria-pressed', d.getAttribute('aria-pressed') !== 'true'); draw(); }));
  firm.addEventListener('input', draw); $('#write').addEventListener('submit', e => e.preventDefault());
  // For people whose email is a website: the same email, ready to paste
  $('#copy').addEventListener('click', async () => {
    const m = letter(), all = `To: ${TO}\nSubject: ${m.subject}\n\n${text(m)}`; let ok = false;
    try { await navigator.clipboard.writeText(all); ok = true; } catch {
      const t = document.createElement('textarea'); t.value = all; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); $('#copy').focus(); }
    told.textContent = ok ? `Copied. Paste it into an email to ${TO}.` : `Copying is blocked here. Please write to ${TO}.`; clearTimeout(back); back = setTimeout(() => told.textContent = said, 6000);
  });
  // The closing button leads back up to the form, set to a walkthrough
  $('.end .go').addEventListener('click', () => { if (at) pick(0, true); });
  pick(0, true); new ResizeObserver(fit).observe($('#wall'));
}
