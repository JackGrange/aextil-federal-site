// The sample app shown on the laptop, and the one path a visitor takes through it. Page contents and look follow the product
// today, with its own styles in app-demo.css. When the product changes, only these two files change.
// The response lives on its opportunity, as a second view of the same page.
// Quillstone Builders and every notice, place, person and figure here are invented.
const APP = (() => {
  const FIRM = 'Quillstone Builders', LEADER = 'Morgan Ellery', TODAY = 'January 2';
  const DOCS = ['Capability statement', 'Past performance', 'Certifications'];
  const FACTS = [['Trade', 'Building construction, NAICS 236220', 0], ['Work area', 'Virginia, Maryland, North Carolina', 0], ['Capabilities', '16, each shown by a project', 1], ['Bonding', '$30M for one project', 1], ['Size', 'Small business', 2]];     // fact, value, the document it came from
  const OPPS = [
    { n: 'Repair Aircraft Hangar, Building 214', id: 'SAMPLE0114', a: 'Fort Alden', office: 'Fort Alden Contracting Office', type: 'Sources Sought', c: 'pursue', rec: 'Worth pursuing', fit: 'Strong fit', due: 'January 14', left: '12 days left', size: '$25M to $40M', time: '540 calendar days', aside: 'Small business', code: 'NAICS 236220', loc: 'Fort Alden, VA', who: 'R. Alvarez', dims: [6, 1], resp: '3 of 5 answers ready',
      line: 'Building construction is the main work here, and it closely matches your record.', match: 'Structural repair, hangar doors and fire suppression match your record.', flags: ['This may need more bonding than your record shows.'],
      ask: ['It is the same work as Maintenance Hangar 6, at a similar value, and reserved for small business.', 'Bonding. The job may reach $40M and your record shows $30M for one project.', 'Maintenance Hangar 6. It matches the building type, the value and the occupied site.'] },
    { n: 'Widen Access Road, Harrow Pass', id: 'SAMPLE0207', a: 'Harrow Pass Ranger District', office: 'Harrow Pass Ranger District', type: 'Solicitation', c: 'watch', rec: 'Watch', fit: 'Partial fit', due: 'Not published', left: 'No deadline published', size: '$10M to $20M', time: '365 calendar days', aside: 'Small business', code: 'NAICS 237310', loc: 'Harrow Pass, NC', who: 'Not stated', dims: [4, 2], resp: 'Not started',
      line: 'You have one road project on file, but road work is not your main trade.', match: 'One road project matches. The trade code is not on your record.', flags: ['The notice publishes no deadline, so confirm it first.'],
      ask: ['It is reserved for small business and inside your work area.', 'The deadline. The notice does not state one.', 'North Gate Access Road. It is the only road project on file.'] },
    { n: 'Update HVAC Controls, Ranger Station', id: 'SAMPLE0311', a: 'Tollgrove Ranger District', office: 'Tollgrove Ranger District', type: 'Solicitation', c: 'pass', rec: 'Not recommended', fit: 'Weak fit', due: 'January 9', left: '7 days left', size: 'Under $1M', time: '90 calendar days', aside: 'None stated', code: 'NAICS 238220', loc: 'Tollgrove, MD', who: 'D. Marsh', dims: [2, 4], resp: 'Not started',
      line: 'Inside your work area, but listed under another trade.', match: 'Only the location matches your record.', flags: ['The Government lists this as mechanical work.'],
      why: [['Trade code', 'Listed as mechanical work, NAICS 238220. Yours is 236220.'], ['Value', 'Under $1M. Your projects on file start at $6M.']],
      ask: ['It is inside your work area. Little else supports it.', 'The trade code. The Government lists this as mechanical work.', 'None. No project on file is a close match.'] }];
  const ASKS = ['Why should we look at this?', 'What is our weakest point?', 'Which project should lead?'];
  const WHY = ['Similar work', 'Location', 'Value', 'Customer', 'Timing'];
  // What the Government asked: the question, the line it becomes in the letter, and its evidence or the choices only the firm can make.
  const QS = [
    { q: 'Company details', a: 'Quillstone Builders LLC submits this response to your Sources Sought notice.', src: DOCS[0], said: 'Provide company name, address and point of contact.', from: 'Capability statement, page 1' },
    { q: 'Business size', a: 'We are a small business under NAICS 236220.', src: DOCS[2], said: 'State business size under the listed trade code.', from: 'Certifications, page 2' },
    { q: 'Similar project', a: 'Maintenance Hangar 6, $28.4M. Structural repair, hangar doors and fire suppression in an occupied building.', src: DOCS[1], said: 'Describe one project of similar size and scope.', from: 'Past performance, page 4, accepted by you' },
    { q: 'Can you bond this job?', gap: 'bonding', picks: [['Yes', 'Our bonding covers a project of this size.'], ['Not yet', 'We would raise our bonding before award.']] },
    { q: 'How would you bid?', gap: 'prime or partner', picks: [['As the prime', 'We would bid as the prime contractor.'], ['With a partner', 'We would bid with a teaming partner.']] }];
  const STYLES = [['Aextil Federal default', 'A plain sources sought letter.', 'Dear Contracting Officer:', 'Respectfully,'], ['Quillstone letter', 'Your own opening and closing.', 'Dear Contracting Officer, thank you for the opportunity to respond.', 'We welcome a call at any time.']];
  const PREP = ['Reading the Government notice', 'Matching past performance', 'Preparing the first draft'];

  const fresh = () => ({ i: 0, page: 'company', sec: 'assess', read: 0, busy: false, sure: false, own: false, opp: 0, ex: -1, ask: -1, dec: {}, why: {}, picks: {}, hot: -1, see: -1, saved: false, sent: false, rec: -1, remind: false, look: 'sent', seen: false, won: '', learn: '', list: 'All', style: 0 });
  const has = (st, i) => !QS[i].picks || st.picks[i] !== undefined, open = st => QS.filter((x, i) => !has(st, i)).length;
  const btn = (text, data, c = '') => `<button class="f-btn ${c}" ${data}>${text}</button>`;
  const pips = o => `<div class="f-pips" role="img" aria-label="${o.dims[0]} of 8 dimensions match, ${o.dims[1]} count against">${Array.from({ length: 8 }, (_, i) => `<i class="${i < o.dims[0] ? 'y' : i < o.dims[0] + o.dims[1] ? 'n' : ''}"></i>`).join('')}</div>`;
  const kv = rows => `<dl class="f-kv">${rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>`;
  const state = (st, i) => st.dec[i] ? `<span class="f-you done ${st.dec[i]}">${st.dec[i]}</span>` : '<span class="f-you">Awaiting your decision</span>';
  const meta = o => `<p class="f-meta"><code>${o.id}</code><span>${o.a}</span><span>${o.type}</span><span class="${o.left.startsWith('No') ? '' : 'f-soon'}">${o.left}</span></p>`;
  const letter = (st, full) => `<h4>${FIRM} LLC</h4><p>${full ? `${TODAY}, 2027<br>` : ''}To: ${OPPS[0].office}<br>Re: ${OPPS[0].n}</p><p>${STYLES[st.style][2]}</p>${QS.map((x, i) => `<p data-k="l${i}" class="${has(st, i) ? st.hot === i ? 'hot' : '' : 'gap'}">${has(st, i) ? x.picks ? x.picks[st.picks[i]][1] : x.a : `Needs your answer: ${x.gap}`}</p>`).join('')}<p>${STYLES[st.style][3]}<br>${LEADER}, Director of Federal Programs</p>`;

  // ---- The two views of one opportunity
  const assess = (st, i, o) => { const d = st.dec[i], w = st.why[i];
    return `<section class="f-card f-bar" data-k="dec">${!d ? `<div data-k="d0"><b>No decision recorded</b><small>The recommendation is an input to your decision, not a gate on it.</small></div><div class="f-acts" data-k="d1">${btn('Pursue', 'data-dec="Pursuing"', 'go')}${btn('Pass', 'data-dec="Passed"')}${btn('Save for later', 'data-dec="Saved"')}</div>`
      : !w ? `<div data-k="d2"><b>${d}</b><small>What decided it?</small></div><div class="f-acts" data-k="d3">${WHY.map((x, k) => btn(x, `data-why="${k}"`)).join('')}</div>`
      : `<div data-k="d4"><b class="f-on">${d}: ${w}</b><small>${LEADER}, ${TODAY}</small></div>${d === 'Pursuing' && !i ? `<ul class="f-prep ${st.busy ? 'run' : ''}" data-k="d5">${PREP.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}`}</section>
    <section class="f-card f-sum" data-k="sum"><div class="f-cols"><div><h2>Opportunity fit</h2><strong>${o.fit}</strong>${pips(o)}<p>${o.match}</p></div><div><h2>Response readiness</h2><strong>${i ? o.resp : st.sent ? 'Sent' : open(st) ? `${5 - open(st)} of 5 answers ready` : 'Ready to send'}</strong><p>${i ? 'A draft starts when you pursue.' : st.sent ? `Recorded by ${LEADER}.` : open(st) ? `${open(st)} only your firm can answer.` : 'Every question is answered.'}</p></div><div><h2>Deadline</h2><strong>${o.due}</strong><p>${o.left}</p></div></div>${o.flags.map(f => `<p class="f-flag">${f}</p>`).join('')}</section>
    <div class="f-split wide"><section class="f-card f-notice" data-k="notice"><h2>The notice</h2>${kv([['Solicitation', `<code>${o.id}</code>`], ['Notice type', o.type], ['Estimated value', o.size], ['Period', o.time], ['Set aside', o.aside], ['Trade code', o.code], ['Location', o.loc], ['Contact', o.who]])}</section>
    <section class="f-card f-asks" data-k="ask"><h2>Ask Aextil Federal</h2>${ASKS.map((a, k) => `<button data-ask="${k}" aria-expanded="${st.ask === k}">${a}</button>${st.ask === k ? `<p data-k="a${k}">${o.ask[k]}</p>` : ''}`).join('')}</section></div>`; };
  const respond = st => { const n = open(st);
    return `<div class="f-split work"><section class="f-paper" data-k="paper">${letter(st)}</section>
      <section class="f-card f-gov" data-k="gov"><h2>What the Government asked<em data-k="n">${n ? `${n} need you` : 'Answered'}</em></h2>${QS.map((x, i) => x.picks ? `<div class="f-q q${i} ${has(st, i) ? 'done' : ''}" data-k="q${i}"><b>${x.q}</b><div class="f-acts">${x.picks.map((p, k) => btn(p[0], `data-pick="${i}" data-k2="${k}" aria-pressed="${st.picks[i] === k}" ${st.saved ? 'disabled' : ''}`)).join('')}</div></div>`
        : `<div class="f-q done q${i}" data-k="q${i}"><button data-see="${i}" aria-expanded="${st.see === i}"><b>${x.q}</b><span>${x.src}</span></button>${st.see === i ? `<div class="f-ev" data-k="ev${i}"><p><small>The notice says</small>${x.said}</p><p><small>Your evidence</small>${x.from}</p></div>` : ''}</div>`).join('')}
      <footer data-k="end">${st.sent ? `<p class="f-ok">Sent by ${LEADER}, ${TODAY}</p>` : st.saved ? btn('Mark as sent', 'data-sent="1"', 'go wide') : btn('Save letter as PDF', `data-save="1" ${n ? 'disabled' : ''}`, 'go wide')}</footer></section></div>`; };

  // ---- The screens. data-k marks a part that can fade or slide on its own when it changes.
  const PAGES = {
    company: st => { const done = st.read >= DOCS.length;
      return `<header class="f-title" data-k="t"><h1>Company profile</h1><p>${done ? '24 projects, 16 capabilities, 3 details missing' : 'Every opportunity is measured against this record.'}</p></header>
        <div class="f-split facts"><section class="f-card f-docs" data-k="docs"><h2>Documents</h2>${DOCS.map((d, i) => `<div class="f-doc ${i < st.read ? 'done' : st.busy && i === st.read ? 'now' : ''}" data-k="d${i}"><b>${d}</b><span>${i < st.read ? 'Read' : st.busy && i === st.read ? 'Reading' : ''}</span></div>`).join('')}
        ${done ? '<p class="f-soft" data-k="kept">Originals are kept exactly as sent.</p>' : btn('Add documents', `data-add="1" ${st.busy ? 'disabled' : ''}`, 'go wide')}</section>
        <section class="f-card f-facts" data-k="facts"><h2>Company facts</h2>${FACTS.map((f, i) => st.read > f[2] ? `<div class="f-fact" data-k="f${i}"><span>${f[0]}</span><b>${f[1]}</b><small>${DOCS[f[2]]}</small></div>` : `<div class="f-fact off" data-k="e${i}"><span>${f[0]}</span><i></i></div>`).join('')}
        <footer data-k="sure">${st.sure ? `<p class="f-ok">Confirmed by ${LEADER}</p>` : done ? btn('Confirm these facts', 'data-sure="1"', 'go') : ''}</footer></section></div>
        ${done ? `<section class="f-card f-proj" data-k="proj"><h2>Projects<em>${st.own ? '24 of 24 in your portfolio' : '1 awaiting review'}</em></h2><div class="f-pro"><div><h3>Maintenance Hangar 6</h3><p>Structural repair, hangar doors and fire suppression in an occupied building.</p></div>${kv([['Value', '$28.4M'], ['Customer', 'Harlan Air Station'], ['Finished', '2023'], ['Missing', '<span class="f-miss">Customer reference</span>']])}</div>
        <footer data-k="own">${st.own ? '<p class="f-ok">Accepted. A response may cite it.</p>' : btn('Accept into portfolio', 'data-own="1"', 'go')}</footer></section>` : ''}`; },
    today: st => `<header class="f-title" data-k="t"><h1>Today</h1><p><b>306</b> worth reviewing from <b>17,734</b> monitored notices</p><p class="f-end">12 new since the last scan</p></header>${OPPS.map((o, i) => `<article class="f-card f-opp" data-k="o${i}"><div class="f-row"><h3>${o.n}</h3><span class="f-rec ${o.c}">${o.rec}</span><span class="f-tag">${o.fit}</span></div>${meta(o)}<p class="f-line1">${o.line}</p>${st.ex === i ? `<div class="f-why" data-k="x${i}">${kv(o.why)}</div>` : ''}
        <div class="f-foot">${state(st, i)}<span class="f-resp">Response: ${i ? o.resp.toLowerCase() : st.sent ? 'sent' : open(st) ? o.resp : 'ready to send'}</span>${o.why ? btn(st.ex === i ? 'Hide' : 'Why not', `data-ex="${i}"`) : ''}${o.why && !st.free ? '' : btn('Decide', `data-open-opp="${i}"`)}</div></article>`).join('')}`,
    opps: st => { const F = ['All', 'Pursuing', 'Saved', 'Passed'], rows = OPPS.map((o, i) => [o, i]).filter(([, i]) => st.list === 'All' || st.dec[i] === st.list);
      return `<header class="f-title" data-k="t"><h1>Opportunities</h1><p>Ranked against your accepted projects</p><div class="f-seg f-end">${F.map(f => `<button data-list="${f}" aria-pressed="${st.list === f}">${f}</button>`).join('')}</div></header>${rows.map(([o, i]) => `<article class="f-card f-opp" data-k="r${i}"><div class="f-row"><h3>${o.n}</h3><span class="f-rec ${o.c}">${o.rec}</span><span class="f-tag">${o.fit}</span></div>${meta(o)}<div class="f-foot">${state(st, i)}<span class="f-resp">${o.size}</span>${btn('Open', `data-open-opp="${i}"`)}</div></article>`).join('') || `<p class="f-card f-soft" data-k="none">Nothing here yet. A decision moves an opportunity into this list.</p>`}`; },
    opp: st => { const i = st.opp, o = OPPS[i], ready = !i && st.dec[0] === 'Pursuing' && !!st.why[0] && !st.busy, n = open(st);
      return `<header class="f-title f-top" data-k="t${i}"><div><h1>${o.n}</h1><p><code>${o.id}</code> ${o.office}</p></div><div class="f-seg f-end" data-k="seg"><button data-sec="assess" aria-pressed="${st.sec === 'assess'}">Assessment</button><button data-sec="response" aria-pressed="${st.sec === 'response'}" ${ready || st.sec === 'response' ? '' : 'disabled'}>Response${ready && !st.sent && n ? `<em>${n}</em>` : ''}</button></div></header>${st.sec === 'response' ? respond(st) : assess(st, i, o)}`; },
    pursuits: st => { const log = [['Sources Sought posted', 'December 2'], ['Decision to pursue', `${TODAY}, ${st.why[0] || 'Similar work'}`], ['Response', st.sent ? `Sent ${TODAY}` : 'In progress'], ['Solicitation', st.seen ? 'Posted February 3' : 'Not yet'], ['Outcome', st.won || 'Not yet']];
      return `<header class="f-title" data-k="t"><h1>Active pursuit pipeline</h1></header><div class="f-pipe"><div class="f-stats" data-k="stats"><div><b>${st.won ? 1 : 2}</b>open pursuits</div><div><b>1</b>needs you next</div><div><b>${st.won ? 1 : 0}</b>closed</div></div>
        <article class="f-card f-opp" data-k="p0"><div class="f-row"><h3>${OPPS[0].n}</h3><span class="f-tag">${st.won || (st.seen ? 'Solicitation' : 'Market research')}</span></div><p class="f-next"><small>Next</small>${st.won ? 'Closed. The record is kept.' : st.sent ? 'Follow up on January 9.' : 'Finish the response by January 14.'}</p>${st.rec === 0 ? `<ol class="f-log" data-k="log">${log.map(x => `<li class="${/^(Not yet|In progress)/.test(x[1]) ? '' : 'on'}"><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>` : ''}<div class="f-foot">${btn(st.rec === 0 ? 'Hide the record' : 'Show the record', 'data-rec="0"')}</div></article>
        <article class="f-card f-opp late" data-k="p1"><div class="f-row"><h3>Replace Boiler Plant, Lakemont VA</h3><span class="f-tag">Solicitation</span></div><p class="f-next"><small>Next</small><b>Closes in 6 days, and nothing is recorded as sent.</b></p></article></div>`; },
    follow: st => { const steps = [['sent', 'Response sent', TODAY, 1], ['posted', 'Solicitation posted', st.remind ? 'February 3' : '', st.remind], ['outcome', 'Outcome', st.won || '', st.won]];
      return `<header class="f-title" data-k="t"><h1>${OPPS[0].n}</h1><p>${OPPS[0].office}</p></header><div class="f-split follow"><section class="f-card f-line" data-k="line">${steps.map(([k, name, when, on]) => k === 'outcome' && st.seen && !st.won ? `<div class="f-step ask" data-k="sask"><b>What came back?</b><div class="f-acts">${btn('Won', 'data-won="Won"')}${btn('Not selected', 'data-won="Not selected"')}</div></div>` : `<button class="f-step ${on ? 'on' : ''}" data-look="${k}" data-k="s${k}" aria-pressed="${st.look === k}" ${on ? '' : 'disabled'}><b>${name}</b><span>${when || 'Not yet'}</span>${k === 'posted' && st.remind && !st.seen ? '<em>New</em>' : ''}</button>`).join('')}</section>
        <section class="f-card f-look" data-k="look-${st.look}">${st.look === 'sent' ? `<h2>Follow up due January 9</h2><p class="f-note"><small>To R. Alvarez, Contracting Officer</small>Good morning. I am following up on our response for Building 214. May we answer any questions about our hangar work?<br><br>${LEADER}</p><footer data-k="rem">${st.remind ? '<p class="f-ok">Reminder set. It repeats every 7 days.</p>' : btn('Remind me on January 9', 'data-remind="1"', 'go')}</footer>`
          : st.look === 'posted' ? `<h2>What changed</h2>${kv([['Stage', 'Solicitation. Offers are now requested.'], ['Due date', 'February 27, moved from February 20'], ['Your record', 'Linked to the response you sent']])}`
          : `<h2>Suggested from this pursuit</h2><p class="f-big">${st.won === 'Won' ? 'Favor hangar work in occupied buildings.' : 'Rank jobs lower when they need more bonding.'}</p><footer data-k="learn">${st.learn ? `<p class="f-ok">${st.learn === 'yes' ? 'Added to your preferences' : 'Preferences unchanged'}</p>` : `<div class="f-acts">${btn('Approve', 'data-learn="yes"', 'go')}${btn('Decline', 'data-learn="no"')}</div>`}</footer>`}</section></div>`; },
    templates: st => `<header class="f-title" data-k="t"><h1>Response style</h1><p>How every letter you send looks</p></header><div class="f-split follow"><section class="f-card f-line plain" data-k="styles">${STYLES.map((s, i) => `<button class="f-step" data-style="${i}" aria-pressed="${st.style === i}"><b>${s[0]}</b><span>${s[1]}</span>${st.style === i ? '<em>In use</em>' : ''}</button>`).join('')}<p class="f-soft">Your wording is checked against your record each time a letter is written.</p></section><section class="f-paper" data-k="pv${st.style}">${letter(st, 1)}</section></div>`
  };

  // ---- The tabs in the order a pursuit moves through them: page, name, what it is for, when to use it
  const TABS = [
    ['company', 'Company', 'Build your record once.', 'Use it on day one, then after each project you finish.'],
    ['today', 'Today', 'Start with what fits.', 'Use it each morning, instead of searching notices.'],
    ['opps', 'Opportunities', 'Decide with the whole case in view.', 'Use it before your team commits time to a response.'],
    ['pursuits', 'Pursuits', 'See everything you committed to.', 'Use it each week, to find what needs you next.'],
    ['follow', 'Follow-Up', 'Stay on it until the outcome.', 'Use it once a response is out.']];
  const RESPOND = ['', '', 'Respond on the same page.', 'Use it to finish what only your firm can answer.'], STYLE = ['', '', 'Sound like your firm.', 'Use it once, to set your opening and closing.'];
  const tab = st => st.page === 'templates' ? STYLE : st.page === 'opp' && st.sec === 'response' ? RESPOND : TABS[STAGE[st.page]];
  // ---- The path: tab, the part to light up, what to press in it, what to do, and why it matters. A step with nothing to press
  // is a pause to read, and the visitor continues from the coach. A number at the end keeps the light on the result that long.
  const HOLD = 1300, nav = (t, page, text, why) => [t, `#menu [data-page="${page}"]`, `#menu [data-page="${page}"]`, text, why];
  const STEPS = [
    [0, '.f-docs', '[data-add]', 'Add your documents.', 'It reads files you already have. There is no keyword list to maintain.'],
    [0, '.f-facts', '[data-sure]', 'Confirm the facts.', 'Each one names the document it came from.', HOLD],
    [0, '.f-proj', '[data-own]', 'Accept the hangar project.', 'A response can cite only the projects you accept.', HOLD],
    nav(1, 'today', 'Open Today.', 'Every monitored notice is now measured against that record.'),
    [1, '#pane', '', 'Look over the list.', 'The best match comes first, and each card says why it is there.'],
    [1, '[data-k="o2"]', '[data-ex="2"]', 'See why this one ranks last.', 'Every ranking comes with its reasons.'],
    [1, '[data-k="o2"]', '', 'Two reasons rule it out.', 'You can set it aside without reading the notice.'],
    [1, '[data-k="o0"]', '[data-open-opp="0"]', 'Open the strongest match.', 'Everything known about it is on one page.'],
    [2, '.f-sum', '', 'Read the assessment.', 'Fit, readiness and deadline, with the risk stated beside them.'],
    [2, '.f-notice', '', 'Check the notice.', 'These are the terms the Government stated, not an estimate.'],
    [2, '.f-asks', '[data-ask="1"]', 'Ask for the weak point.', 'You can question any recommendation in plain words.'],
    [2, '.f-asks', '', 'Read the answer.', 'You know the risk before your team commits time.'],
    [2, '.f-bar', '[data-dec="Pursuing"]', 'Pursue it.', 'The decision is always yours.'],
    [2, '.f-bar', '[data-why]', 'Choose the main reason.', 'It stays on record with your name and the date.', 2900],
    [2, '.f-seg [data-sec="response"]', '[data-sec="response"]', 'Open the response.', 'The first draft is ready, on the same opportunity.'],
    [2, '.f-split.work', '', 'Read the draft.', 'Three of five answers came from your record. The amber lines are left for you.'],
    [2, '.q2', '[data-see="2"]', 'Check an answer.', 'Open the similar project to see what it rests on.'],
    [2, '.q2', '', 'Trace it to the source.', 'The Government’s question sits beside your evidence for it.'],
    [2, '.q3', '[data-pick="3"]', 'Answer the bonding question.', 'Only your firm knows this, so it asks instead of guessing.'],
    [2, '.f-split.work', '[data-pick="4"]', 'Choose how you would bid.', 'Your last answer is already in the letter, in blue.'],
    [2, '.f-split.work', '[data-save]', 'Save the letter.', 'The PDF holds the letter alone, without the review notes.'],
    [2, '.f-gov', '[data-sent]', 'Email it yourself, then mark it sent.', 'Aextil Federal never submits for you.', HOLD],
    nav(3, 'pursuits', 'Open Pursuits.', 'Only the work you chose to pursue is tracked here.'),
    [3, '.f-pipe', '[data-rec]', 'Open the hangar record.', 'Each pursuit names its next step, and late ones stand out.'],
    [3, '[data-k="p0"]', '', 'One job, one record.', 'The notice, your decision, the response and the outcome stay together.'],
    nav(4, 'follow', 'Open Follow-Up.', 'Every response you send waits here for an answer.'),
    [4, '.f-look', '[data-remind]', 'Set the reminder.', 'The note is already drafted. You send it when the day comes.', HOLD],
    [4, '[data-k="sposted"]', '[data-look="posted"]', 'Weeks later, open what is new.', 'The Government has acted on this pursuit.'],
    [4, '.f-look', '', 'See what changed.', 'You learn it here, without checking the notice every day.'],
    [4, '[data-k="sask"]', '[data-won]', 'Record what came back.', 'Won or not, the result stays with the pursuit.'],
    [4, '.f-look', '[data-learn]', 'Approve or decline the suggestion.', 'What you approve shapes what Today shows you next.']];
  const STAGE = { company: 0, today: 1, opps: 2, opp: 2, pursuits: 3, follow: 4, templates: -1 };
  const menu = [['today', 'Today'], ['opps', 'Opportunities'], ['pursuits', 'Pursuits'], ['follow', 'Follow-Up'], ['company', 'Company'], ['templates', 'Templates']].map(m => `<button data-page="${m[0]}">${m[1]}</button>`).join('');       // the app's own order

  // What a press changes. Reading documents takes time, so product.js counts st.read up.
  function press(st, d) {
    if (d.page) { st.page = d.page; st.hot = -1; }
    if (d.openOpp) { st.opp = +d.openOpp; st.ask = -1; st.sec = 'assess'; st.page = 'opp'; }
    if (d.sec) { st.sec = d.sec; st.hot = -1; }
    if (d.sure) st.sure = true;
    if (d.own) st.own = true;
    if (d.ex) st.ex = st.ex === +d.ex ? -1 : +d.ex;
    if (d.ask) st.ask = st.ask === +d.ask ? -1 : +d.ask;
    if (d.dec) st.dec[st.opp] = d.dec;
    if (d.why) st.why[st.opp] = WHY[d.why];
    if (d.see) { st.see = st.see === +d.see ? -1 : +d.see; st.hot = st.see; }
    if (d.pick) { st.picks[d.pick] = +d.k2; st.hot = +d.pick; st.see = -1; }
    if (d.save) { st.saved = true; st.hot = -1; }
    if (d.sent) st.sent = true;
    if (d.rec) st.rec = st.rec === +d.rec ? -1 : +d.rec;
    if (d.remind) st.remind = true;
    if (d.look) { st.look = d.look; if (d.look === 'posted') st.seen = true; }
    if (d.won) { st.won = d.won; st.look = 'outcome'; }
    if (d.learn) st.learn = d.learn;
    if (d.list) st.list = d.list;
    if (d.style) st.style = +d.style;
  }
  return { DOCS, PAGES, TABS, STEPS, STAGE, tab, menu, fresh, press };
})();
