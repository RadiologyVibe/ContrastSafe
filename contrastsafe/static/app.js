'use strict';

// ─── Tab Navigation ──────────────────────────────────────────────────────────
function showTab(id, btn) {
  document.querySelectorAll('[id^="tab-"]').forEach(t => t.classList.add('d-none'));
  document.getElementById('tab-' + id).classList.remove('d-none');
  document.querySelectorAll('.tab-pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

// ─── GBCA Agents Data ────────────────────────────────────────────────────────
const GBCA_AGENTS = [
  // Group I — High NSF risk (avoid in eGFR < 30, any dialysis)
  { id: 'gadodiamide', name: 'Gadodiamide', brand: 'Omniscan', group: 'I', conc: 0.5, chelate: 'Linear non-ionic', nsfRisk: 'High' },
  { id: 'gadopentetate', name: 'Gadopentetate dimeglumine', brand: 'Magnevist', group: 'I', conc: 0.5, chelate: 'Linear ionic', nsfRisk: 'High' },
  { id: 'gadoversetamide', name: 'Gadoversetamide', brand: 'OptiMARK', group: 'I', conc: 0.5, chelate: 'Linear non-ionic', nsfRisk: 'High' },
  // Group II — Intermediate NSF risk
  { id: 'gadobenate', name: 'Gadobenate dimeglumine', brand: 'MultiHance', group: 'II', conc: 0.5, chelate: 'Linear ionic', nsfRisk: 'Intermediate' },
  { id: 'gadofosveset', name: 'Gadofosveset trisodium', brand: 'Vasovist/Ablavar', group: 'II', conc: 0.25, chelate: 'Linear ionic', nsfRisk: 'Intermediate' },
  // Group III — Low NSF risk
  { id: 'gadobutrol', name: 'Gadobutrol', brand: 'Gadavist/Gadovist', group: 'III', conc: 1.0, chelate: 'Macrocyclic non-ionic', nsfRisk: 'Low' },
  { id: 'gadoteridol', name: 'Gadoteridol', brand: 'ProHance', group: 'III', conc: 0.5, chelate: 'Macrocyclic non-ionic', nsfRisk: 'Low' },
  { id: 'gadoterate', name: 'Gadoterate meglumine', brand: 'Dotarem', group: 'III', conc: 0.5, chelate: 'Macrocyclic ionic', nsfRisk: 'Low' },
  { id: 'gadobutrol2', name: 'Gadopiclenol', brand: 'Vueway', group: 'III', conc: 0.5, chelate: 'Macrocyclic non-ionic', nsfRisk: 'Low' },
];

let selectedAgent = null;
let selectedReaction = null;

document.addEventListener('DOMContentLoaded', () => {
  renderAgentChips();
});

// ─── Iodinated Contrast ───────────────────────────────────────────────────────
function calcIodinated() {
  const weight = parseFloat(document.getElementById('io_weight')?.value);
  const egfr = parseFloat(document.getElementById('io_egfr')?.value);
  const reaction = document.getElementById('io_reaction')?.value;
  const metformin = document.getElementById('io_metformin')?.checked;
  const nsaid = document.getElementById('io_nsaid')?.checked;
  const thyroid = document.getElementById('io_thyroid')?.value;
  const conc = parseFloat(document.getElementById('io_conc')?.value);
  const studyType = document.getElementById('io_study')?.value;
  const container = document.getElementById('iodinated_results');

  if (!weight || weight < 1) {
    container.innerHTML = `<div class="panel text-center text-muted py-5"><i class="bi bi-droplet fs-3 d-block mb-2"></i>Enter patient weight to begin</div>`;
    return;
  }

  // Dose calculation
  let dosePerKg = 1.5, maxVol = 180;
  let studyLabel = 'CT Standard';
  if (studyType === 'ct_body') { dosePerKg = 2.0; maxVol = 180; studyLabel = 'CT Body'; }
  else if (studyType === 'cta') { dosePerKg = 1.5; maxVol = 150; studyLabel = 'CTA'; }
  else if (studyType === 'cardiac_cta') { dosePerKg = 1.0; maxVol = 100; studyLabel = 'Cardiac CTA'; }

  const calcVol = Math.min(dosePerKg * weight, maxVol);
  const iodineMass = calcVol * conc / 1000; // in grams

  // eGFR risk stratification (ACR Manual on Contrast Media 2023)
  let ckdRisk = null;
  let ckdCard = '';
  if (!isNaN(egfr)) {
    if (egfr >= 45) {
      ckdRisk = 'safe';
      ckdCard = `<div class="risk-card risk-safe">
        <div class="d-flex align-items-center gap-3">
          <span class="risk-icon">✅</span>
          <div>
            <div class="fw-bold fs-6">eGFR ${egfr} mL/min — Low risk</div>
            <div class="text-muted small mt-1">eGFR ≥ 45 mL/min: Standard iodinated contrast can be administered without dose modification. No prehydration routinely required for eGFR ≥ 45.</div>
          </div>
        </div>
      </div>`;
    } else if (egfr >= 30) {
      ckdRisk = 'caution';
      ckdCard = `<div class="risk-card risk-caution">
        <div class="d-flex align-items-center gap-3">
          <span class="risk-icon">⚠️</span>
          <div>
            <div class="fw-bold fs-6">eGFR ${egfr} mL/min — Increased risk (CIN)</div>
            <div class="text-muted small mt-1">eGFR 30–44 mL/min: Risk of contrast-induced nephropathy (CIN) is increased. Consider IV hydration (0.9% NaCl 1 mL/kg/hr for 3–4 hrs pre and post). Use lowest effective dose. Discuss benefit vs risk with referring clinician.</div>
            <div class="mt-2"><strong>IV Hydration:</strong> 0.9% NaCl — ${Math.round(weight * 1)} mL/hr for 3–4 hrs before and after contrast</div>
          </div>
        </div>
      </div>`;
    } else if (egfr >= 1) {
      ckdRisk = 'high';
      ckdCard = `<div class="risk-card risk-high">
        <div class="d-flex align-items-center gap-3">
          <span class="risk-icon">🔴</span>
          <div>
            <div class="fw-bold fs-6">eGFR ${egfr} mL/min — High risk</div>
            <div class="text-muted small mt-1">eGFR &lt; 30 mL/min: High risk of CIN and worsening renal function. Discuss urgently with referring clinician. Consider MRI (non-gadolinium) or unenhanced CT alternatives. If contrast is clinically essential, aggressive hydration (IV 0.9% NaCl) and post-procedure monitoring of creatinine at 48–72 hrs.</div>
          </div>
        </div>
      </div>`;
    } else {
      ckdRisk = 'dialysis';
      ckdCard = `<div class="risk-card risk-safe">
        <div class="d-flex align-items-center gap-3">
          <span class="risk-icon">✅</span>
          <div>
            <div class="fw-bold fs-6">Dialysis-dependent — Safe to administer</div>
            <div class="text-muted small mt-1">Patients on haemodialysis: No remaining renal function to protect. Contrast can be given freely. Coordinate contrast timing with dialysis schedule (ideally dialyse within 24 hrs post-contrast to clear contrast medium).</div>
          </div>
        </div>
      </div>`;
    }
  }

  // Prior reaction
  let rxCard = '';
  if (reaction !== 'none') {
    const rxLevel = reaction === 'mild' ? 'Mild prior reaction' : reaction === 'moderate' ? 'Moderate prior reaction' : 'Severe prior reaction';
    const rxColor = reaction === 'mild' ? 'risk-caution' : 'risk-contraindicated';
    rxCard = `<div class="risk-card ${rxColor}">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">${reaction === 'mild' ? '⚠️' : '🚨'}</span>
        <div>
          <div class="fw-bold fs-6">${rxLevel} to iodinated contrast</div>
          <div class="text-muted small mt-1">
            ${reaction === 'mild' ? 'Mild prior reaction: Premedication recommended if contrast is necessary. Use a different (preferably non-ionic) contrast agent.' :
              reaction === 'moderate' ? 'Moderate prior reaction: Premedication with corticosteroids + antihistamine is required. Consider consulting radiologist/allergist. Use non-ionic low-osmolality contrast.' :
              'Severe/anaphylactic reaction: Very high breakthrough risk. Discuss carefully with patient and clinician. If contrast is absolutely necessary — premedicate, be prepared for resuscitation, have crash cart at bedside. Consider alternative imaging.'}
          </div>
          ${reaction !== 'mild' ? `<div class="mt-2 fw-semibold" style="font-size:0.85rem">→ See Premedication Protocol tab</div>` : ''}
        </div>
      </div>
    </div>`;
  }

  // Metformin
  let metCard = '';
  if (metformin) {
    const metAction = !isNaN(egfr) && egfr < 30 ?
      'HOLD metformin at time of contrast. Restart only after 48 hours when renal function confirmed stable.' :
      'Continue metformin. ACR 2023: Hold only required if eGFR < 30 mL/min at time of contrast.';
    const metClass = !isNaN(egfr) && egfr < 30 ? 'risk-high' : 'risk-safe';
    metCard = `<div class="risk-card ${metClass}">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">${!isNaN(egfr) && egfr < 30 ? '⚠️' : '✅'}</span>
        <div>
          <div class="fw-bold fs-6">Metformin — ${!isNaN(egfr) && egfr < 30 ? 'Action required' : 'No action required'}</div>
          <div class="text-muted small mt-1">${metAction}</div>
        </div>
      </div>
    </div>`;
  }

  // Thyroid
  let thyCard = '';
  if (thyroid !== 'none') {
    thyCard = `<div class="risk-card risk-caution">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">⚠️</span>
        <div>
          <div class="fw-bold fs-6">Thyroid disease — Endocrinology consultation recommended</div>
          <div class="text-muted small mt-1">
            ${thyroid === 'hyperthyroid' ? 'Active hyperthyroidism / Graves disease: Large iodine load from contrast may precipitate thyroid storm or iodine-induced thyrotoxicosis. Consult endocrinology before proceeding.' :
              'Planned radioiodine (RAI) therapy: Iodinated contrast saturates thyroid uptake and may negate RAI therapy for up to 6–8 weeks. Discuss with endocrinology — delay contrast-enhanced imaging if RAI is planned imminently.'}
          </div>
        </div>
      </div>
    </div>`;
  }

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-lg-5">
        <div class="panel mb-4">
          <div class="fw-bold fs-5 mb-3"><i class="bi bi-calculator me-2 text-primary"></i>Dose Calculation</div>
          <div class="dose-result mb-3">
            <div class="text-muted small mb-1">${studyLabel} — ${dosePerKg} mL/kg (max ${maxVol} mL)</div>
            <div class="fw-bold fs-1 text-primary">${calcVol.toFixed(0)} mL</div>
            <div class="text-muted">${conc} mg I/mL — Total iodine: ${iodineMass.toFixed(1)} g</div>
          </div>
          <div class="row g-2">
            <div class="col-6 text-center p-3 rounded-3" style="background:#f8faff">
              <div class="fw-bold">${weight} kg</div><div class="small text-muted">Patient weight</div>
            </div>
            <div class="col-6 text-center p-3 rounded-3" style="background:#f8faff">
              <div class="fw-bold">${calcVol.toFixed(0)} mL</div><div class="small text-muted">Volume</div>
            </div>
            <div class="col-6 text-center p-3 rounded-3" style="background:#f8faff">
              <div class="fw-bold">${conc} mg/mL</div><div class="small text-muted">Concentration</div>
            </div>
            <div class="col-6 text-center p-3 rounded-3" style="background:#f8faff">
              <div class="fw-bold">${iodineMass.toFixed(1)} g</div><div class="small text-muted">Total iodine</div>
            </div>
          </div>
        </div>
      </div>
      <div class="col-lg-7">
        <div class="fw-bold fs-5 mb-3"><i class="bi bi-shield-check me-2 text-danger"></i>Safety Assessment</div>
        ${!ckdCard && !rxCard && !metCard && !thyCard ?
          `<div class="risk-card risk-safe"><div class="d-flex gap-3"><span class="risk-icon">✅</span><div><div class="fw-bold fs-6">No significant risk factors identified</div><div class="text-muted small mt-1">Contrast can be administered per standard protocol. Maintain IV access for 30 minutes post-injection.</div></div></div></div>` : ''}
        ${ckdCard}${rxCard}${metCard}${thyCard}
        <div class="mt-3 p-3 rounded-3" style="background:#f0f7ff;font-size:0.8rem;border-left:4px solid #2c7be5">
          <strong>ACR Manual on Contrast Media v2023:</strong> The definition of contrast-induced nephropathy (CIN) is an absolute increase in serum creatinine of ≥0.5 mg/dL or ≥25% within 48–72 hrs of contrast. True CIN (attributable to contrast alone) is rare at eGFR ≥30.
        </div>
      </div>
    </div>`;
}

// ─── Gadolinium ───────────────────────────────────────────────────────────────
function renderAgentChips() {
  const container = document.getElementById('agentChips');
  if (!container) return;
  container.innerHTML = GBCA_AGENTS.map(a => {
    const nsfClass = a.nsfRisk === 'High' ? 'nsf-I' : a.nsfRisk === 'Intermediate' ? 'nsf-II' : 'nsf-III';
    return `<button class="agent-chip ${nsfClass} ${selectedAgent?.id === a.id ? 'selected' : ''}" onclick="selectAgent('${a.id}')">
      ${a.brand}<br><small>Group ${a.group}</small>
    </button>`;
  }).join('');
}

function selectAgent(id) {
  selectedAgent = GBCA_AGENTS.find(a => a.id === id);
  renderAgentChips();
  calcGadolinium();
}

function calcGadolinium() {
  const weight = parseFloat(document.getElementById('gd_weight')?.value);
  const egfr = parseFloat(document.getElementById('gd_egfr')?.value);
  const doseType = parseFloat(document.getElementById('gd_dose_type')?.value);
  const dialysis = document.getElementById('gd_dialysis')?.value;
  const container = document.getElementById('gadolinium_results');

  if (!weight || weight < 1) {
    container.innerHTML = `<div class="panel text-center text-muted py-5"><i class="bi bi-activity fs-3 d-block mb-2"></i>Enter patient weight to begin</div>`;
    return;
  }

  const agent = selectedAgent;
  const doseMMol = doseType * weight; // mmol
  const doseML = agent ? (doseMMol / agent.conc).toFixed(1) : '—';

  // NSF risk stratification
  let nsfRisk, nsfCard;
  const onDialysis = dialysis !== 'none';
  const egfrLow = !isNaN(egfr) && egfr < 30;
  const egfrMod = !isNaN(egfr) && egfr >= 30 && egfr < 45;

  if (!agent) {
    nsfCard = `<div class="risk-card risk-caution"><div class="fw-bold">Select a GBCA agent to see NSF risk assessment</div></div>`;
  } else if (agent.group === 'I' && (onDialysis || egfrLow)) {
    nsfCard = `<div class="risk-card risk-contraindicated">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">🚫</span>
        <div>
          <div class="fw-bold fs-6">${agent.brand} — Group I GBCA — AVOID</div>
          <div class="text-muted small mt-1">Group I (high-risk) GBCAs are contraindicated at eGFR &lt; 30 mL/min or in dialysis-dependent patients due to high risk of Nephrogenic Systemic Fibrosis (NSF). Use a Group III macrocyclic agent instead.</div>
        </div>
      </div>
    </div>`;
  } else if (agent.group === 'I') {
    nsfCard = `<div class="risk-card risk-caution">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">⚠️</span>
        <div>
          <div class="fw-bold fs-6">${agent.brand} — Group I GBCA — Use with caution</div>
          <div class="text-muted small mt-1">Group I agents carry the highest NSF risk. eGFR is currently ${egfr || '?'} — avoid if eGFR &lt; 30. Consider switching to a Group III macrocyclic agent (gadobutrol, gadoterate, gadoteridol).</div>
        </div>
      </div>
    </div>`;
  } else if (agent.group === 'II' && (onDialysis || egfrLow)) {
    nsfCard = `<div class="risk-card risk-caution">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">⚠️</span>
        <div>
          <div class="fw-bold fs-6">${agent.brand} — Group II GBCA — Caution in severe CKD</div>
          <div class="text-muted small mt-1">Group II agents carry intermediate NSF risk. With eGFR &lt; 30 or dialysis, consider switching to a Group III macrocyclic agent. If used, ensure prompt dialysis scheduling and document benefit/risk discussion.</div>
        </div>
      </div>
    </div>`;
  } else {
    const riskClass = agent.group === 'III' ? 'risk-safe' : 'risk-caution';
    nsfCard = `<div class="risk-card ${riskClass}">
      <div class="d-flex align-items-center gap-3">
        <span class="risk-icon">${agent.group === 'III' ? '✅' : '⚠️'}</span>
        <div>
          <div class="fw-bold fs-6">${agent.brand} (${agent.chelate}) — Group ${agent.group} — ${agent.group === 'III' ? 'Preferred agent' : 'Intermediate risk'}</div>
          <div class="text-muted small mt-1">${agent.group === 'III' ? 'Macrocyclic agents have the lowest NSF risk and lowest tissue retention. This is the preferred agent class for patients with CKD or any renal impairment.' : 'Intermediate NSF risk. Document renal function. Prefer Group III agents in CKD.'}</div>
        </div>
      </div>
    </div>`;
  }

  // Dialysis guidance
  let dialysisCard = '';
  if (onDialysis && agent) {
    dialysisCard = `<div class="risk-card risk-caution">
      <div class="fw-bold fs-6 mb-1">Dialysis Scheduling</div>
      <div class="text-muted small">
        ${dialysis === 'hemo' ? 'Haemodialysis: Schedule dialysis as soon as possible after GBCA administration (ideally within 3 hours). Three haemodialysis sessions remove ~98% of GBCA. However, haemodialysis does NOT eliminate NSF risk — prevention by agent selection is paramount.' :
          'Peritoneal dialysis: Very inefficient GBCA removal (~3.5% per exchange). Avoid Group I and II GBCAs entirely. If Group III is essential, consider urgent conversion to haemodialysis post-procedure.'}
      </div>
    </div>`;
  }

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-lg-5">
        <div class="panel mb-4">
          <div class="fw-bold fs-5 mb-3"><i class="bi bi-calculator me-2 text-success"></i>Dose Calculation</div>
          <div class="dose-result mb-3">
            <div class="text-muted small mb-1">${agent ? agent.name + ' (' + agent.brand + ')' : 'No agent selected'} — ${doseType} mmol/kg</div>
            <div class="fw-bold fs-1 text-success">${agent ? doseML : '—'} mL</div>
            <div class="text-muted">${doseMMol.toFixed(2)} mmol total — ${agent ? agent.conc + ' mol/L concentration' : ''}</div>
          </div>
          ${agent ? `<div class="row g-2">
            <div class="col-6 text-center p-2 rounded-3" style="background:#f0fff4">
              <div class="fw-bold">${agent.brand}</div><div class="small text-muted">Agent</div>
            </div>
            <div class="col-6 text-center p-2 rounded-3" style="background:#f0fff4">
              <div class="fw-bold">Group ${agent.group}</div><div class="small text-muted">NSF risk: ${agent.nsfRisk}</div>
            </div>
            <div class="col-6 text-center p-2 rounded-3" style="background:#f0fff4">
              <div class="fw-bold">${agent.chelate}</div><div class="small text-muted">Chelate type</div>
            </div>
            <div class="col-6 text-center p-2 rounded-3" style="background:#f0fff4">
              <div class="fw-bold">${doseML} mL</div><div class="small text-muted">Volume</div>
            </div>
          </div>` : ''}
        </div>
      </div>
      <div class="col-lg-7">
        <div class="fw-bold fs-5 mb-3"><i class="bi bi-shield-check me-2 text-danger"></i>NSF Risk Assessment</div>
        ${nsfCard}${dialysisCard}
        <div class="mt-3 p-3 rounded-3" style="background:#f0fff4;font-size:0.8rem;border-left:4px solid #22c55e">
          <strong>ACR GBCA Groups (2023):</strong> Group I (high NSF risk — linear non-ionic): Omniscan, OptiMARK, Magnevist. Group II (intermediate): MultiHance, Vasovist. Group III (low risk — macrocyclic preferred): Gadavist, ProHance, Dotarem. Prefer Group III agents in all patients with eGFR &lt; 60 mL/min.
        </div>
      </div>
    </div>`;
}

// ─── Contrast Reaction Management ────────────────────────────────────────────
function selectReaction(type) {
  selectedReaction = type;
  ['mild','moderate','severe'].forEach(t => {
    const btn = document.getElementById(`btn-${t}`);
    if (btn) {
      btn.className = `btn text-start ${t === type ? (t === 'mild' ? 'btn-success' : t === 'moderate' ? 'btn-warning' : 'btn-danger') : (t === 'mild' ? 'btn-outline-success' : t === 'moderate' ? 'btn-outline-warning' : 'btn-outline-danger')}`;
    }
  });
  renderReactionProtocol();
}

function calcReaction() {
  renderReactionProtocol();
}

function renderReactionProtocol() {
  const container = document.getElementById('reaction_protocol');
  if (!selectedReaction) return;
  const weight = parseFloat(document.getElementById('rx_weight')?.value) || 70;

  const epi_IM = (0.3).toFixed(1);  // 0.3 mg IM for adult (0.01 mg/kg, max 0.5 mg)
  const epi_IM_vol = '0.3 mL'; // of 1:1000
  const epi_IV = '1 mg (10 mL of 1:10,000)'; // for cardiac arrest
  const diphenhydramine = weight <= 20 ? '1 mg/kg IV (max 50 mg)' : '25–50 mg IV/IM';
  const methylpred = '125 mg IV';
  const hydrocortisone = '200–400 mg IV (alternative)';
  const albuterol = '2.5 mg nebulised (repeat q 20 min if needed)';
  const atropine = '0.6–1 mg IV (repeat q 5 min, max 3 mg)';
  const glucagon = '1 mg IV/IM (for anaphylaxis on beta-blockers)';
  const normal_saline = `${weight >= 50 ? '1000' : Math.round(weight * 20)} mL 0.9% NaCl IV bolus`;

  if (selectedReaction === 'mild') {
    container.innerHTML = `
      <div class="panel">
        <div class="d-flex align-items-center gap-3 mb-4">
          <span style="font-size:2rem">🟢</span>
          <div>
            <div class="fw-bold fs-5 text-success">Mild Reaction Protocol</div>
            <div class="text-muted small">Urticaria, skin flushing, itching, nausea, single episode of vomiting, mild headache, dizziness</div>
          </div>
        </div>

        <div class="reaction-step reaction-mild mb-2">
          <div class="d-flex align-items-start gap-3">
            <div class="step-number step-mild">1</div>
            <div><div class="fw-semibold">STOP contrast injection</div><div class="text-muted small">If still being administered</div></div>
          </div>
        </div>
        <div class="reaction-step reaction-mild mb-2">
          <div class="d-flex align-items-start gap-3">
            <div class="step-number step-mild">2</div>
            <div><div class="fw-semibold">Maintain IV access — observe for 30 minutes</div><div class="text-muted small">Most mild reactions resolve spontaneously without treatment</div></div>
          </div>
        </div>
        <div class="reaction-step reaction-mild mb-2">
          <div class="d-flex align-items-start gap-3">
            <div class="step-number step-mild">3</div>
            <div>
              <div class="fw-semibold">Diphenhydramine (Benadryl) — for urticaria/pruritis</div>
              <div class="drug-card mt-2 d-inline-block">
                <div class="drug-name">DIPHENHYDRAMINE</div>
                <div class="drug-dose">${diphenhydramine}</div>
                <div class="text-muted small">IV/IM/PO — antihistamine (H1 blocker)</div>
              </div>
              <div class="text-muted small mt-1">Note: antihistamines do NOT prevent anaphylaxis — they treat symptoms only</div>
            </div>
          </div>
        </div>
        <div class="reaction-step reaction-mild mb-2">
          <div class="d-flex align-items-start gap-3">
            <div class="step-number step-mild">4</div>
            <div><div class="fw-semibold">Monitor vital signs q5–10 minutes</div><div class="text-muted small">Document all events, times, and interventions. Escalate to moderate protocol if symptoms progress.</div></div>
          </div>
        </div>
        <div class="reaction-step reaction-mild">
          <div class="d-flex align-items-start gap-3">
            <div class="step-number step-mild">5</div>
            <div><div class="fw-semibold">Discharge criteria</div><div class="text-muted small">Stable vitals, symptoms resolved/improved, responsible adult present. Provide written instructions — advise to return if symptoms recur or worsen. Document reaction type and treatment in radiology report.</div></div>
          </div>
        </div>
      </div>`;
  }

  else if (selectedReaction === 'moderate') {
    container.innerHTML = `
      <div class="panel">
        <div class="d-flex align-items-center gap-3 mb-4">
          <span style="font-size:2rem">🟡</span>
          <div>
            <div class="fw-bold fs-5 text-warning">Moderate Reaction Protocol</div>
            <div class="text-muted small">Diffuse urticaria, facial/laryngeal oedema, bronchospasm, hypertension, moderate bradycardia, vomiting</div>
          </div>
        </div>

        <div class="reaction-step reaction-moderate mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-moderate">1</div>
            <div><div class="fw-semibold">STOP contrast. Call for help. Do NOT leave patient alone.</div></div>
          </div>
        </div>

        <div class="reaction-step reaction-moderate mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-moderate">2</div>
            <div>
              <div class="fw-semibold">Epinephrine (adrenaline) 1:1000 IM — FIRST LINE for bronchospasm / angioedema</div>
              <div class="row g-2 mt-1">
                <div class="col-auto">
                  <div class="drug-card">
                    <div class="drug-name">EPINEPHRINE 1:1000</div>
                    <div class="drug-dose">${epi_IM} mg IM</div>
                    <div class="text-muted small">${epi_IM_vol} — inject into anterolateral thigh<br>Repeat q5 min if no response (max 3 doses)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-moderate mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-moderate">3</div>
            <div>
              <div class="fw-semibold">Supplemental oxygen + IV fluid</div>
              <div class="row g-2 mt-1">
                <div class="col-auto">
                  <div class="drug-card"><div class="drug-name">O₂</div><div class="drug-dose">6–10 L/min</div><div class="text-muted small">Face mask</div></div>
                </div>
                <div class="col-auto">
                  <div class="drug-card"><div class="drug-name">0.9% NaCl</div><div class="drug-dose">${normal_saline}</div><div class="text-muted small">IV bolus for hypotension</div></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-moderate mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-moderate">4</div>
            <div>
              <div class="fw-semibold">Adjuncts (after epinephrine)</div>
              <div class="row g-2 mt-1">
                <div class="col-auto"><div class="drug-card"><div class="drug-name">DIPHENHYDRAMINE</div><div class="drug-dose">${diphenhydramine}</div><div class="text-muted small">H1 blocker — IV</div></div></div>
                <div class="col-auto"><div class="drug-card"><div class="drug-name">METHYLPREDNISOLONE</div><div class="drug-dose">${methylpred}</div><div class="text-muted small">IV — prevents biphasic reaction</div></div></div>
                <div class="col-auto"><div class="drug-card"><div class="drug-name">ALBUTEROL</div><div class="drug-dose">${albuterol}</div><div class="text-muted small">For bronchospasm</div></div></div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-moderate">
          <div class="d-flex gap-3">
            <div class="step-number step-moderate">5</div>
            <div><div class="fw-semibold">Transfer to emergency department for observation (minimum 4–6 hrs)</div><div class="text-muted small">Biphasic anaphylaxis can occur 1–72 hrs after initial reaction. Document all interventions. Arrange allergy follow-up.</div></div>
          </div>
        </div>
      </div>`;
  }

  else if (selectedReaction === 'severe') {
    container.innerHTML = `
      <div class="panel">
        <div class="d-flex align-items-center gap-3 mb-4">
          <span style="font-size:2rem">🔴</span>
          <div>
            <div class="fw-bold fs-5 text-danger">Severe / Anaphylaxis Protocol</div>
            <div class="text-muted small">Severe bronchospasm, laryngeal oedema, cardiovascular collapse, loss of consciousness, cardiac arrest</div>
          </div>
        </div>

        <div class="alert alert-danger fw-bold mb-3">⚠️ CALL CODE / 2222 IMMEDIATELY</div>

        <div class="reaction-step reaction-severe mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">1</div>
            <div><div class="fw-semibold">CALL CODE TEAM — 2222 / Emergency services</div><div class="text-muted small">Do not leave patient. Position: supine with legs elevated (unless breathing difficulty — then semi-upright)</div></div>
          </div>
        </div>

        <div class="reaction-step reaction-severe mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">2</div>
            <div>
              <div class="fw-semibold">Epinephrine 1:1000 IM — IMMEDIATELY (do not delay)</div>
              <div class="row g-2 mt-1">
                <div class="col-auto">
                  <div class="drug-card" style="border-color:#dc2626">
                    <div class="drug-name">EPINEPHRINE 1:1000</div>
                    <div class="drug-dose">${epi_IM} mg IM</div>
                    <div class="text-muted small">Anterolateral thigh — repeat q5 min if needed</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-severe mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">3</div>
            <div>
              <div class="fw-semibold">Oxygen — high-flow</div>
              <div class="drug-card mt-1 d-inline-block">
                <div class="drug-name">O₂</div>
                <div class="drug-dose">15 L/min</div>
                <div class="text-muted small">Non-rebreather mask — prepare for intubation if stridor / failing airway</div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-severe mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">4</div>
            <div>
              <div class="fw-semibold">IV Fluids — large bore IV access</div>
              <div class="drug-card mt-1 d-inline-block">
                <div class="drug-name">0.9% NaCl</div>
                <div class="drug-dose">${normal_saline}</div>
                <div class="text-muted small">Repeat as needed for hypotension / cardiovascular collapse</div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-severe mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">5</div>
            <div>
              <div class="fw-semibold">Cardiac Arrest / Refractory Anaphylaxis — IV Epinephrine</div>
              <div class="row g-2 mt-1">
                <div class="col-auto">
                  <div class="drug-card" style="border-color:#dc2626">
                    <div class="drug-name">EPINEPHRINE 1:10,000 IV</div>
                    <div class="drug-dose">${epi_IV}</div>
                    <div class="text-muted small">Slow IV push — only if arrest or profound refractory hypotension<br>Begin CPR if no pulse</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-severe mb-2">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">6</div>
            <div>
              <div class="fw-semibold">Adjunct drugs (after code team arrival)</div>
              <div class="row g-2 mt-1">
                <div class="col-auto"><div class="drug-card"><div class="drug-name">DIPHENHYDRAMINE</div><div class="drug-dose">50 mg IV</div><div class="text-muted small">H1 blocker — secondary</div></div></div>
                <div class="col-auto"><div class="drug-card"><div class="drug-name">METHYLPREDNISOLONE</div><div class="drug-dose">${methylpred}</div><div class="text-muted small">Prevents biphasic reaction</div></div></div>
                <div class="col-auto"><div class="drug-card"><div class="drug-name">ATROPINE</div><div class="drug-dose">${atropine}</div><div class="text-muted small">For bradycardia</div></div></div>
                <div class="col-auto"><div class="drug-card"><div class="drug-name">GLUCAGON</div><div class="drug-dose">${glucagon}</div><div class="text-muted small">If on beta-blockers — epinephrine may be less effective</div></div></div>
              </div>
            </div>
          </div>
        </div>

        <div class="reaction-step reaction-severe">
          <div class="d-flex gap-3">
            <div class="step-number step-severe">7</div>
            <div><div class="fw-semibold">Transfer to ICU / Resuscitation bay. Document everything.</div><div class="text-muted small">File adverse event report. Arrange allergy/immunology referral. Future contrast should be discussed with radiology and allergy. Patient should carry MedicAlert.</div></div>
          </div>
        </div>
      </div>`;
  }
}
