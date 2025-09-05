// =========================
// Configuración básica
// =========================
const COST_PER_POINT = 30; // Costo de cada punto de IV en tokens
const stats = ["hp","atk","def","spa","spd","spe"]; // Lista de stats
const statNames = { hp:"HP", atk:"ATK", def:"DEF", spa:"SPA", spd:"SPD", spe:"SPE" }; // Nombres legibles

// =========================
// Elementos del DOM
// =========================
const ivPanel = document.getElementById("ivPanel"); // Panel izquierdo (inputs)
const resultadoEl = document.getElementById("resultado"); // Panel derecho (resultados)
const messageEl = document.getElementById("message"); // Mensajes de error/info
const costPerPointEl = document.getElementById("costPerPoint"); // Mostrar costo por punto
const preset6 = document.getElementById("preset6"); // Botón preset 6x31
const preset5 = document.getElementById("preset5"); // Botón preset 5x31
const helpToggle = document.getElementById("helpToggle"); // Botón mostrar/ocultar ayuda
const helpBox = document.getElementById("helpBox"); // Caja de ayuda
const modeRadios = document.querySelectorAll('input[name="mode"]'); // Radio botones Delta/Objetivo

costPerPointEl.textContent = COST_PER_POINT; // Mostrar costo inicial
let mode = 'delta'; // Modo inicial: delta

// =========================
// Mostrar/ocultar ayuda
// =========================
helpToggle.addEventListener('click', () => {
  helpBox.style.display = helpBox.style.display === 'block' ? 'none' : 'block';
});

// =========================
// Generar formulario de stats dinámicamente
// =========================
function generarStats() {
  let html = `<form id="ivForm">`;
  // Cabecera de la tabla
  html += `<div class="stat-row header-row">
            <div class="stat-label">Stat</div>
            <div class="stat-ini">IV inicial</div>
            <div class="stat-arrow"></div>
            <div class="stat-b">Cambio / Objetivo</div>
            <div class="stat-final">Final</div>
          </div>`;

  // Filas para cada stat
  stats.forEach(s => {
    html += `<div class="stat-row">
      <div class="stat-label">${statNames[s]}</div>
      <input class="stat-ini" id="${s}Ini" type="number" min="0" max="31" value="0">
      <div class="stat-arrow">→</div>
      <div class="stat-b-group">
        <button class="step dec" data-stat="${s}" type="button">−</button>
        <input class="stat-b" id="${s}B" type="number" min="-31" max="31" value="0">
        <button class="step inc" data-stat="${s}" type="button">+</button>
      </div>
      <div class="stat-final"><span id="${s}Final" class="final-badge">0</span></div>
    </div>`;
  });

  // Botón reset
  html += `<div class="actions">
    <button id="resetBtn" type="button">Reset</button>
  </div>`;
  html += `</form><div id="message" class="message"></div>`;
  ivPanel.innerHTML = html;
}
generarStats();

// =========================
// Funciones auxiliares
// =========================
function clampInt(v,min,max){ return Math.max(min, Math.min(max, Math.trunc(Number(v)||0))); }
function setMessage(txt){ if(messageEl) messageEl.textContent=txt; }
function clearMessage(){ if(messageEl) messageEl.textContent=""; }

// =========================
// Modo Delta / Objetivo
// =========================
function updateModeUI(){
  const checked = document.querySelector('input[name="mode"]:checked');
  mode = checked ? checked.value : 'delta';

  // Mostrar/ocultar presets según modo
  if(mode === 'target'){
    preset6.style.display = 'inline-block';
    preset5.style.display = 'inline-block';
  } else {
    preset6.style.display = 'none';
    preset5.style.display = 'none';
  }

  stats.forEach(s=>{
    const iniEl = document.getElementById(s+"Ini");
    const bEl = document.getElementById(s+"B");
    const inc = document.querySelector(`.step.inc[data-stat="${s}"]`);
    const dec = document.querySelector(`.step.dec[data-stat="${s}"]`);
    const iniVal = iniEl ? clampInt(Number(iniEl.value),0,31) : 0;

    if(!bEl) return;

    if(mode==='delta'){
      bEl.min=-31; bEl.max=31;
      bEl.placeholder="± puntos (ej. 5 o -2)";
      if(inc) inc.disabled=false;
      if(dec) dec.disabled=false;
    } else {
      bEl.min=0; bEl.max=31;
      bEl.placeholder="valor final (0–31)";
      if(inc) inc.disabled=true;
      if(dec) dec.disabled=true;
      if(bEl.value==="") bEl.value = iniVal;
    }
  });
  liveCalculate();
}
modeRadios.forEach(r=>r.addEventListener('change',updateModeUI));

// =========================
// Calcular resultados en vivo
// =========================
function liveCalculate(){
  if(!resultadoEl) return { totalTokens:0, finales:[] };

  let totalTokens=0;
  let finales=[];
  let clampMessages=[];

  stats.forEach(s=>{
    const iniEl = document.getElementById(s+"Ini");
    const bEl = document.getElementById(s+"B");
    const badge = document.getElementById(s+"Final");

    const ini = iniEl ? clampInt(Number(iniEl.value),0,31) : 0;
    const bRaw = bEl ? bEl.value : "";
    const bClean = (typeof bRaw==="string") ? bRaw.replace(/[^\d\-]/g,"") : bRaw;
    const bVal = bClean===""?0:Number(bClean);

    let final;
    if(mode==='delta'){
      if(ini>=31 && bVal>0) final=31;
      else if(ini<=0 && bVal<0) final=0;
      else final=ini+Math.trunc(bVal);
    } else final=Math.trunc(bVal);

    const finalClamped=clampInt(final,0,31);
    if(final!==finalClamped) clampMessages.push(`${statNames[s]}: ${final} → ${finalClamped}`);
    const diff = Math.abs(finalClamped-ini);
    totalTokens+=diff*COST_PER_POINT;
    finales.push(finalClamped);

    if(badge){
      badge.textContent=finalClamped;
      badge.classList.remove("final-pos","final-neg");
      if(finalClamped>ini) badge.classList.add("final-pos");
      else if(finalClamped<ini) badge.classList.add("final-neg");
    }
  });

  let html = `<div class="total">Total Tokens Necesarios: ${totalTokens}</div>`;
  stats.forEach((s,i)=>{
    const ini = clampInt(Number(document.getElementById(s+"Ini").value),0,31);
    const finalV = finales[i];
    const diff = Math.abs(finalV-ini);
    const costo = diff*COST_PER_POINT;
    html+=`<div class="stat-line">${statNames[s]}: ${ini} → ${finalV} (Δ ${diff}) — Costo: ${costo} tokens</div>`;
  });
  html+=`<div style="margin-top:12px;"><strong>IVs Finales:</strong> [${finales.join("/")}]</div>`;
  resultadoEl.innerHTML = `<div class="resultado-content">${html}</div>`;

  if(clampMessages.length) setMessage("Se ajustaron valores fuera de rango: "+clampMessages.join("; "));
  else clearMessage();

  return { totalTokens, finales };
}

// =========================
// Botones +/- (incremento/decremento)
// =========================
document.querySelectorAll('.step').forEach(btn => {
  btn.addEventListener('click', e => {
    e.preventDefault();
    const stat = btn.dataset.stat;
    const input = document.getElementById(stat + "B");
    const iniEl = document.getElementById(stat + "Ini");
    if (!input || !iniEl) return;
    const iniVal = clampInt(Number(iniEl.value || 0), 0, 31);
    if (mode !== 'delta') return;

    const step = btn.classList.contains('inc') ? 1 : -1;
    let current = Number(input.value || 0);

    if (iniVal + current + step > 31) current = 31 - iniVal;
    else if (iniVal + current + step < 0) current = -iniVal;
    else current += step;

    input.value = current;
    liveCalculate();
    updateStepButtons(stat);
  });
});

// =========================
// Actualizar estado de botones +/- según IV inicial y delta
// =========================
function updateStepButtons(stat){
  const iniEl = document.getElementById(stat+"Ini");
  const bEl = document.getElementById(stat+"B");
  const inc = document.querySelector(`.step.inc[data-stat="${stat}"]`);
  const dec = document.querySelector(`.step.dec[data-stat="${stat}"]`);
  if(!iniEl || !bEl || !inc || !dec) return;
  const iniVal = clampInt(Number(iniEl.value||0),0,31);
  const delta = Number(bEl.value||0);

  if(mode==='delta'){
    dec.disabled = (iniVal + delta <= 0);
    inc.disabled = (iniVal + delta >= 31);
  } else {
    dec.disabled = true;
    inc.disabled = true;
  }
}

// =========================
// Actualizar botones cada vez que cambia algún input
// =========================
document.addEventListener('input', e=>{
  const inp = e.target;
  if(inp.classList.contains('stat-ini') || inp.classList.contains('stat-b')){
    stats.forEach(s => updateStepButtons(s));
  }
});

// =========================
// Inputs en vivo (clamp automático)
// =========================
document.addEventListener('input', e=>{
  const inp=e.target;
  if(inp.classList.contains('stat-ini')) inp.value=clampInt(inp.value,0,31);
  if(inp.classList.contains('stat-b')) inp.value=clampInt(inp.value, mode==='delta'?-31:0, mode==='delta'?31:31);
  liveCalculate();
});

// =========================
// Resetear formulario
// =========================
document.addEventListener('click', e=>{
  if(e.target.id!=='resetBtn') return;
  stats.forEach(s=>{
    document.getElementById(s+"Ini").value=0;
    document.getElementById(s+"B").value=0;
    const badge=document.getElementById(s+"Final");
    badge.textContent=0;
    badge.classList.remove("final-pos","final-neg");
  });
  resultadoEl.innerHTML=`<p class="placeholder">Aquí aparecerá el costo en tokens.</p>`;
  clearMessage();
});

// =========================
// Presets
// =========================
// Preset 6×31: todos los stats al máximo
preset6.addEventListener('click', ()=>{
  document.querySelector('input[name="mode"][value="target"]').checked=true;
  updateModeUI();
  stats.forEach(s=>document.getElementById(s+"B").value=31);
  liveCalculate();
  Swal.fire({
    icon: 'success',
    title: 'Preset 6×31 aplicado',
    timer: 2000,
    showConfirmButton: false
  });
});

// Preset 5×31: un stat queda fuera con SweetAlert y validación
preset5.addEventListener('click', async () => {
  const map = { hp:"hp", atk:"atk", def:"def", spa:"spa", spd:"spd", vel:"spe" };
  let opt;

  while (true) {
    const { value: statInput } = await Swal.fire({
      title: '¿Qué stat querés dejar fuera del 5×31?',
      input: 'text',
      inputLabel: 'Hp, Atk, Def, Spa, Spd o Vel',
      inputPlaceholder: 'Escribe el stat...',
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) return 'Debes escribir un stat';
        const v = value.trim().toLowerCase();
        if (/\d/.test(v)) return '❌ No se permiten números';
        if (!map.hasOwnProperty(v)) return '❌ Debe ser: Hp, Atk, Def, Spa, Spd o Vel';
        return null;
      }
    });

    if (statInput === undefined) return; // Canceló
    opt = statInput.trim().toLowerCase();
    break;
  }

  document.querySelector('input[name="mode"][value="target"]').checked = true;
  updateModeUI();

  stats.forEach(s => {
    document.getElementById(s + "B").value = (s === map[opt] ? document.getElementById(s + "Ini").value : 31);
  });

  liveCalculate();
  Swal.fire({
    icon: 'success',
    title: 'Preset 5×31 aplicado',
    text: `Dejaste fuera ${opt.toUpperCase()}`,
    timer: 2500,
    showConfirmButton: false
  });
});

// =========================
// Inicializar
// =========================
updateModeUI();
liveCalculate();