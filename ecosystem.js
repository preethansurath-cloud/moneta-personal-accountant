/* Moneta Financial Ecosystem: official-source catalogue UI.
   Financial outcomes use simple deterministic browser calculations. */
var monetaCatalogue = null;
var monetaCatalogueLoading = false;
var monetaCatalogueError = '';

function ecoEsc(value) {
  const text = String(value ?? '');
  return text.replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c]);
}
function ecoMoney(value) { return typeof money === 'function' ? money(Number(value) || 0) : `₹${Number(value || 0).toLocaleString('en-IN')}`; }
function ecoJson(value, fallback) { try { return JSON.parse(value || ''); } catch { return fallback; } }
function ecoLink(url, label) { return `<a class="button outline sm" href="${ecoEsc(url)}" target="_blank" rel="noreferrer">${ecoEsc(label)} ↗</a>`; }
function ecoData() { data.ecosystem = data.ecosystem || { credit: { online: 0, offline: 0, due: '', balance: 0 }, scheme: {}, insurance: {}, savings: {} }; return data.ecosystem; }
function ecoCatalogueShell(label, detail) {
  return `${title(label, detail)}<section class="card panel"><div class="empty"><div class="kicker">TRUSTED CATALOGUE</div><h2>${monetaCatalogueError ? 'Catalogue unavailable' : 'Loading official-source catalogue…'}</h2><p>${ecoEsc(monetaCatalogueError || 'Moneta is loading source links and their verification status.')}</p><button class="button primary" onclick="loadMonetaCatalogue(true)">Try again</button></div></section>`;
}
async function loadMonetaCatalogue(force) {
  if (monetaCatalogueLoading || (monetaCatalogue && !force)) return;
  monetaCatalogueLoading = true; monetaCatalogueError = '';
  try {
    const response = await fetch('/api/catalogue/all', { credentials: 'same-origin' });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || 'The catalogue could not be loaded.');
    monetaCatalogue = payload;
  } catch (error) { monetaCatalogueError = error.message || 'The catalogue could not be loaded.'; }
  finally {
    monetaCatalogueLoading = false;
    if (typeof page !== 'undefined' && ['Government schemes', 'Insurance advisor', 'Savings planner', 'Credit advisor'].includes(page)) render();
  }
}
function ecoReady(label, detail) { if (!monetaCatalogue) { loadMonetaCatalogue(); return ecoCatalogueShell(label, detail); } return ''; }
function ecoSourceNote(sourceId) {
  const source = (monetaCatalogue.sources || []).find(item => item.id === sourceId);
  if (!source) return '';
  const date = source.last_verified_at ? new Date(source.last_verified_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'date not provided';
  return `<p class="hint" style="margin:13px 0 0">Source: <a href="${ecoEsc(source.source_url)}" target="_blank" rel="noreferrer">${ecoEsc(source.authority)}</a> · ${ecoEsc(source.verification_status.replaceAll('_', ' '))} · reviewed ${date}</p>`;
}
function ecoSave(module, input, result) {
  fetch('/api/catalogue/recommendations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ module, input, result }) }).catch(() => {});
}
function governmentSchemesPage() {
  const loading = ecoReady('Government Scheme Finder', 'Signal Match finds official scheme directories using only the profile details you choose.');
  if (loading) return loading;
  const stored = ecoData().scheme || {};
  return `${title('Government Scheme Finder', 'Signal Match shows possible official routes — it never confirms eligibility.')}<div class="grid dashboard-grid"><section class="card"><div class="card-head"><div><h2>Build a discovery profile</h2><p>Use a few facts to prioritize the right official directories.</p></div><span class="tag">NO DOCUMENT UPLOAD</span></div><div class="form-grid">
    <div class="field"><label for="schemeAge">Age</label><input id="schemeAge" type="number" min="0" max="120" value="${ecoEsc(stored.age || '')}" placeholder="Example: 22"></div>
    <div class="field"><label for="schemeSalary">Monthly income (₹)</label><input id="schemeSalary" type="number" min="0" value="${ecoEsc(stored.salary ?? data.income ?? '')}"></div>
    <div class="field"><label for="schemeOccupation">Occupation</label><select id="schemeOccupation">${['Salaried','Student','Self-employed','Business owner','Freelancer','Other'].map(value => `<option ${stored.occupation === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
    <div class="field"><label for="schemeState">State</label><select id="schemeState">${['Tamil Nadu','Other state'].map(value => `<option ${stored.state === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
    <div class="checkrow"><label for="schemeStudent"><b>Student</b><div class="hint">Include education routes</div></label><input id="schemeStudent" type="checkbox" ${stored.student ? 'checked' : ''}></div>
    <div class="checkrow"><label for="schemeDisability"><b>Disability support</b><div class="hint">Include accessibility-related routes</div></label><input id="schemeDisability" type="checkbox" ${stored.has_disability ? 'checked' : ''}></div>
  </div><div class="actions"><button class="button primary" onclick="findGovernmentSchemes()">Find official routes</button><a class="button outline" target="_blank" rel="noreferrer" href="https://www.myscheme.gov.in/">Open myScheme ↗</a></div><div id="schemeResults"></div></section><section class="card"><div class="card-head"><div><h2>How Signal Match works</h2><p>Novelty: explainable recommendations</p></div></div><div class="checkrow"><b>1. You choose profile details</b><span class="tag">PRIVATE</span></div><div class="checkrow"><b>2. Moneta matches broad public tags</b><span class="tag">POTENTIAL</span></div><div class="checkrow"><b>3. You verify on government website</b><span class="tag">REQUIRED</span></div><p class="hint">Moneta does not submit applications or make decisions. Each card keeps its source and review date visible.</p>${ecoSourceNote('myscheme')}${ecoSourceNote('tn-gov')}</section></div>`;
}
function findGovernmentSchemes() {
  const profile = { age: Number(document.getElementById('schemeAge').value) || null, salary: Number(document.getElementById('schemeSalary').value) || 0, occupation: document.getElementById('schemeOccupation').value, state: document.getElementById('schemeState').value, student: document.getElementById('schemeStudent').checked, has_disability: document.getElementById('schemeDisability').checked };
  ecoData().scheme = profile; save();
  const matches = (monetaCatalogue.schemes || []).map(item => {
    const eligibility = ecoJson(item.eligibility_json, {}); let reasons = [];
    if (eligibility.student && profile.student) reasons.push('Student option selected');
    if (eligibility.has_disability && profile.has_disability) reasons.push('Disability-support option selected');
    if (Array.isArray(eligibility.occupation) && eligibility.occupation.includes(profile.occupation)) reasons.push(`${profile.occupation} selected`);
    if (Array.isArray(eligibility.state) && eligibility.state.includes(profile.state)) reasons.push(`${profile.state} selected`);
    return { ...item, reasons, score: reasons.length };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  const shown = matches.length ? matches : (monetaCatalogue.schemes || []).filter(item => item.category === 'Welfare' || item.category === 'Education').slice(0, 2).map(item => ({ ...item, reasons: ['Start with the official directory'], score: 0 }));
  document.getElementById('schemeResults').innerHTML = `<div class="result" aria-live="polite"><b>Potential matches — verify eligibility</b><p class="hint">This is a discovery result, based on the details you selected. It is not approval or a benefits calculation.</p>${shown.map(item => `<div class="checkrow"><div><b>${ecoEsc(item.name)}</b><div class="hint">${ecoEsc(item.short_benefit)}<br><span class="tag">${ecoEsc(item.reasons.join(' · '))}</span></div></div><a class="button soft sm" href="${ecoEsc(item.apply_url)}" target="_blank" rel="noreferrer">Verify & apply ↗</a></div>`).join('')}</div>`;
  ecoSave('schemes', profile, { matches: shown.map(item => item.id) });
}
function insuranceAdvisorPage() {
  const loading = ecoReady('Insurance Advisor', 'Cover Lens compares protection categories without inventing a quote.'); if (loading) return loading;
  const stored = ecoData().insurance || {};
  return `${title('Insurance Advisor', 'Cover Lens maps your protection need to official insurance guidance.')}<div class="grid dashboard-grid"><section class="card"><div class="card-head"><div><h2>Plan protection before products</h2><p>Get a simple monthly affordability guardrail; compare quotes only on official policy documents.</p></div><span class="tag">NO PREMIUM PROMISE</span></div><div class="form-grid">${ecoField('insIncome','Monthly income (₹)',stored.income ?? data.income ?? 0)}${ecoField('insExpenses','Essential monthly expenses (₹)',stored.expenses ?? data.expenses ?? 0)}${ecoField('insDependents','People financially dependent on you',stored.dependents ?? 0)}<div class="field"><label for="insNeed">Main protection need</label><select id="insNeed">${['Health','Life','Accident','All'].map(value => `<option ${stored.need === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div><div class="field full"><label for="insQuote">Optional: actual monthly quote received (₹)</label><input id="insQuote" type="number" min="0" value="${ecoEsc(stored.quote ?? '')}" placeholder="Enter only a quote you received from an insurer"></div></div><div class="actions"><button class="button primary" onclick="reviewInsuranceNeed()">Review protection fit</button><a class="button outline" href="https://irdai.gov.in/" target="_blank" rel="noreferrer">Check IRDAI guidance ↗</a></div><div id="insuranceResult"></div></section><section class="card"><h2 style="font:700 15px Manrope">Cover Lens checklist</h2><p class="hint">Compare like-for-like cover, exclusions, waiting period, premium frequency, co-pay, claim process and policy wording. Price alone is not a protection score.</p>${(monetaCatalogue.insurance || []).map(item => `<div class="checkrow"><div><b>${ecoEsc(item.product_name)}</b><div class="hint">${ecoEsc(item.coverage_summary)}</div></div><span class="tag">${ecoEsc(item.category)}</span></div>`).join('')}${ecoSourceNote('irdai')}</section></div>`;
}
function ecoField(id, label, value) { return `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" min="0" value="${ecoEsc(value)}"></div>`; }
function reviewInsuranceNeed() {
  const input = { income: Number(document.getElementById('insIncome').value) || 0, expenses: Number(document.getElementById('insExpenses').value) || 0, dependents: Number(document.getElementById('insDependents').value) || 0, need: document.getElementById('insNeed').value, quote: Number(document.getElementById('insQuote').value) || 0 };
  ecoData().insurance = input; save(); const room = Math.max(0, input.income - input.expenses); const guide = Math.round(Math.min(room * .08, input.income * .10));
  const categories = (monetaCatalogue.insurance || []).filter(item => input.need === 'All' || item.category === input.need);
  const quoteStatus = !input.quote ? 'Enter an insurer quote only if you want to compare it with this guardrail.' : input.quote <= guide ? 'The quote is within this personal planning guardrail. Check full policy value before deciding.' : 'The quote is above this planning guardrail. Review your budget and policy value; this is not a recommendation to reject it.';
  document.getElementById('insuranceResult').innerHTML = `<div class="result" aria-live="polite"><span class="kicker">YOUR PROTECTION CHECK</span><br><strong>${ecoMoney(guide)} / month</strong><p class="hint">Illustrative maximum planning guardrail: the smaller of 8% of your available monthly room (${ecoMoney(room)}) or 10% of income. This is not a premium estimate.</p><div class="checkrow"><b>${ecoEsc(quoteStatus)}</b><span class="tag">${input.quote ? 'QUOTE CHECKED' : 'NO QUOTE'}</span></div>${categories.map(item => `<div class="checkrow"><div><b>${ecoEsc(item.product_name)}</b><div class="hint">Waiting periods: ${ecoEsc(item.waiting_period_text)}<br>Exclusions: ${ecoEsc(item.exclusions_text)}</div></div><a class="button outline sm" target="_blank" rel="noreferrer" href="${ecoEsc(item.source_url)}">Official guidance ↗</a></div>`).join('')}</div>`;
  ecoSave('insurance', input, { guardrail: guide, categories: categories.map(item => item.id) });
}
function savingsPlannerPage() {
  const loading = ecoReady('Savings & Investment Planner', 'Pocket Path compares verified saving-product facts, then makes the goal math clear.'); if (loading) return loading;
  const stored = ecoData().savings || {};
  const products = monetaCatalogue.savings || [];
  return `${title('Savings & Investment Planner', 'Pocket Path separates emergency money from long-term locked savings.')}<div class="grid dashboard-grid"><section class="card"><div class="card-head"><div><h2>Plan a goal without guessing returns</h2><p>Moneta calculates your contribution path. Product rates remain labelled as source values that may change.</p></div><span class="tag">RATES VERIFIED</span></div><div class="form-grid">${ecoField('saveEssential','Essential monthly expenses (₹)',stored.essential ?? data.expenses ?? 0)}${ecoField('saveCurrent','Already saved for this goal (₹)',stored.current ?? data.saved ?? 0)}${ecoField('saveGoal','Goal amount (₹)',stored.goal ?? 50000)}${ecoField('saveMonthly','Monthly contribution (₹)',stored.monthly ?? data.target ?? 3000)}</div><div class="actions"><button class="button primary" onclick="planSavingsPath()">Build my path</button><a class="button outline" href="https://www.indiapost.gov.in/banking-services/savings" target="_blank" rel="noreferrer">India Post savings ↗</a></div><div id="savingsPlanResult"></div></section><section class="card"><div class="card-head"><div><h2>Verified product cards</h2><p>Compare facts before committing money.</p></div></div>${products.map(item => `<div class="checkrow"><div><b>${ecoEsc(item.name)}</b><div class="hint">${ecoEsc(item.rate_text)} · ${ecoEsc(item.lock_in_text)}<br>${ecoEsc(item.min_investment_text)} · ${ecoEsc(item.risk_text)}</div></div><a class="button soft sm" target="_blank" rel="noreferrer" href="${ecoEsc(item.source_url)}">Source ↗</a></div>`).join('')}${ecoSourceNote('indiapost')}</section></div>`;
}
function planSavingsPath() {
  const input = { essential: Number(document.getElementById('saveEssential').value) || 0, current: Number(document.getElementById('saveCurrent').value) || 0, goal: Number(document.getElementById('saveGoal').value) || 0, monthly: Number(document.getElementById('saveMonthly').value) || 0 };
  ecoData().savings = input; save(); const emergencyGoal = input.essential * 3; const remaining = Math.max(0, input.goal - input.current); const months = input.monthly > 0 ? Math.ceil(remaining / input.monthly) : null; const completion = months ? new Date(new Date().getFullYear(), new Date().getMonth() + months, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : 'set a monthly contribution';
  document.getElementById('savingsPlanResult').innerHTML = `<div class="result" aria-live="polite"><span class="kicker">POCKET PATH</span><br><strong>${months ? `${months} months` : 'Contribution needed'}</strong><p class="hint">${ecoMoney(input.current)} saved + ${ecoMoney(input.monthly)} each month covers ${ecoMoney(remaining)} remaining by approximately ${completion}. This calculation excludes interest and market returns.</p><div class="checkrow"><div><b>${input.current < emergencyGoal ? 'Build a cash cushion first' : 'Emergency cushion checkpoint reached'}</b><div class="hint">Three months of the expenses entered = ${ecoMoney(emergencyGoal)}. Keep money needed soon accessible before choosing a long lock-in.</div></div><span class="tag">${input.current < emergencyGoal ? 'PRIORITY' : 'CHECKED'}</span></div></div>`;
  ecoSave('savings', input, { months, completion, emergencyGoal });
}
function creditAdvisorPage() {
  const loading = ecoReady('Smart Credit Card Advisor', 'Card Compass rewards full-payment discipline before rewards calculations.'); if (loading) return loading;
  const stored = ecoData().credit || {};
  return `${title('Smart Credit Card Advisor', 'Card Compass compares public card facts, planned spend and a payment-safety guardrail.')}<div class="grid dashboard-grid"><section class="card"><div class="card-head"><div><h2>Use only non-sensitive planning numbers</h2><p>Never enter card number, CVV, PIN, OTP, bank password or account credentials.</p></div><span class="tag">MANUAL ONLY</span></div><div class="form-grid">${ecoField('ccIncome','Monthly take-home income (₹)',stored.income ?? data.income ?? 0)}${ecoField('ccOnline','Expected eligible online spend / month (₹)',stored.online ?? 0)}${ecoField('ccOffline','Expected eligible offline spend / month (₹)',stored.offline ?? 0)}${ecoField('ccBalance','Current statement balance (₹)',stored.balance ?? 0)}<div class="field"><label for="ccFullPay">Can you pay the full statement by its due date?</label><select id="ccFullPay"><option ${stored.fullPay !== 'Yes' ? 'selected' : ''}>No / Not sure</option><option ${stored.fullPay === 'Yes' ? 'selected' : ''}>Yes</option></select></div><div class="field"><label for="ccDue">Next due date (optional)</label><input id="ccDue" type="date" value="${ecoEsc(stored.due || '')}"></div></div><div class="actions"><button class="button primary" onclick="runCreditCompass()">Compare safely</button><button class="button outline" onclick="saveCreditTracker()">Save due tracker</button></div><div id="creditResult"></div></section><section class="card"><div class="card-head"><div><h2>Official card catalogue</h2><p>No approval is promised; income eligibility is never guessed.</p></div></div>${(monetaCatalogue.cards || []).map(item => `<div class="checkrow"><div><b>${ecoEsc(item.card_name)}</b><div class="hint">${ecoEsc(item.annual_fee_text)}<br>${ecoEsc(item.benefit_text)}</div></div><a class="button soft sm" target="_blank" rel="noreferrer" href="${ecoEsc(item.official_url)}">Official card ↗</a></div>`).join('')}${ecoSourceNote('sbicard')}</section></div>`;
}
function creditInput() { return { income: Number(document.getElementById('ccIncome').value) || 0, online: Number(document.getElementById('ccOnline').value) || 0, offline: Number(document.getElementById('ccOffline').value) || 0, balance: Number(document.getElementById('ccBalance').value) || 0, fullPay: document.getElementById('ccFullPay').value, due: document.getElementById('ccDue').value }; }
function saveCreditTracker() { const input = creditInput(); ecoData().credit = input; save(); toast('Credit due tracker saved on this device.'); }
function runCreditCompass() {
  const input = creditInput(); ecoData().credit = input; save(); const card = (monetaCatalogue.cards || [])[0]; if (!card) return;
  const onlineRate = Number(card.online_reward_rate) || 0, offlineRate = Number(card.offline_reward_rate) || 0; const annualCashback = (input.online * onlineRate + input.offline * offlineRate) * 12 / 100;
  const discipline = input.fullPay === 'Yes'; const result = !discipline ? `<b>PAYMENT SAFETY FIRST</b><p class="hint">Do not choose a card for rewards until you can pay the full statement by the due date. Interest and late charges can exceed any cashback. Consider using debit/UPI or reducing planned card use while you set a repayment plan.</p>` : `<b>Potential comparison for ${ecoEsc(card.card_name)}</b><p class="hint">At the public reward rates in this catalogue, eligible planned spending gives an illustrative maximum of ${ecoMoney(annualCashback)} per year before exclusions, caps, fees and taxes. This is not a promised benefit.</p>`;
  document.getElementById('creditResult').innerHTML = `<div class="result" aria-live="polite"><span class="kicker">CARD COMPASS</span><br>${result}<div class="checkrow"><div><b>Statement balance</b><div class="hint">${ecoMoney(input.balance)}${input.due ? ` · due ${ecoEsc(new Date(`${input.due}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}` : ' · set a due date for a reminder'}</div></div><span class="tag">MANUAL TRACKER</span></div><div class="checkrow"><div><b>Eligibility and terms</b><div class="hint">${ecoEsc(card.income_requirement_text)} Read exclusions, caps, annual fee and current MITC before applying.</div></div><a class="button outline sm" href="${ecoEsc(card.terms_url)}" target="_blank" rel="noreferrer">Read terms ↗</a></div></div>`;
  ecoSave('credit', input, { card: card.id, annualCashback, discipline });
}
