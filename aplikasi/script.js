/* ===================================================================
   STAKEYARD — simulasi konsensus Proof-of-Stake (edukasi, bukan kripto nyata)
   =================================================================== */

const PALETTE = ['#E8C468','#5EE6C0','#7AA2FF','#FF8FB1','#C792EA','#5BD0E0','#F2A65A'];

let validators = [];
let chain = [];
let round = 1;
let busy = false;

const $ = (sel) => document.querySelector(sel);
const chainTrack   = $('#chainTrack');
const validatorList= $('#validatorList');
const eventLog     = $('#eventLog');
const wheelSvg      = $('#wheelSvg');
const wheelResult   = $('#wheelResult');
const attestRow     = $('#attestRow');
const roundLabel    = $('#roundLabel');
const inspector     = $('#inspector');
const inspectorBody = $('#inspectorBody');

function uid(){ return Math.random().toString(36).slice(2,8); }

function seedValidators(){
  validators = [
    { id: uid(), name:'Anggrek',  stake: 420, color: PALETTE[0], status:'active', proposed:0, slashCount:0 },
    { id: uid(), name:'Belibis',  stake: 260, color: PALETTE[1], status:'active', proposed:0, slashCount:0 },
    { id: uid(), name:'Cendana',  stake: 180, color: PALETTE[2], status:'active', proposed:0, slashCount:0 },
    { id: uid(), name:'Delima',   stake:  95, color: PALETTE[3], status:'active', proposed:0, slashCount:0 },
    { id: uid(), name:'Embun',    stake:  45, color: PALETTE[4], status:'active', proposed:0, slashCount:0 },
  ];
}

function seedChain(){
  chain = [{
    height:0, hash: genHash(), parent:'0x000000', proposer:'Genesis',
    color:'#E8C468', attesters:[], ts: nowLabel(), genesis:true
  }];
}

function genHash(){
  return '0x' + Array.from({length:8}, ()=> '0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
}

function nowLabel(){
  const d = new Date();
  return d.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
}

/* ---------------- logging ---------------- */
function log(msg, kind='info'){
  const line = document.createElement('div');
  line.className = `log-line ${kind}`;
  line.innerHTML = `<span class="t">${nowLabel()}</span><span class="msg">${msg}</span>`;
  eventLog.prepend(line);
  while(eventLog.children.length > 60) eventLog.removeChild(eventLog.lastChild);
}

/* ---------------- rendering: validators ---------------- */
function totalActiveStake(){
  return validators.filter(v=>v.status==='active').reduce((s,v)=>s+v.stake,0);
}

function renderValidators(proposerId=null){
  validatorList.innerHTML = '';
  const total = validators.reduce((s,v)=>s+v.stake,0) || 1;
  validators.forEach(v=>{
    const pct = (v.stake/total*100);
    const row = document.createElement('div');
    row.className = 'validator-row' + (v.id===proposerId ? ' proposer':'') + (v.status==='slashed' ? ' slashed':'');
    row.innerHTML = `
      <div class="v-top">
        <div class="v-name"><span class="v-dot" style="background:${v.color}"></span>${v.name}</div>
        <button class="v-remove" data-id="${v.id}" title="Keluarkan validator">✕</button>
      </div>
      <div class="v-bar-track"><div class="v-bar-fill" style="width:${pct}%; background:${v.color}"></div></div>
      <div class="v-meta">
        <span>${v.stake.toLocaleString('id-ID')} stake · ${pct.toFixed(1)}%</span>
        <span class="v-status ${v.status==='slashed' ? 'slashed':'active'}">${v.status==='slashed' ? 'di-slash' : 'aktif'} · ${v.proposed} blok</span>
      </div>`;
    validatorList.appendChild(row);
  });
  validatorList.querySelectorAll('.v-remove').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      if(busy) return;
      const id = btn.dataset.id;
      validators = validators.filter(v=>v.id!==id);
      if(validators.length < 2){ log('Minimal 2 validator diperlukan untuk konsensus.', 'slash'); seedValidators(); }
      renderValidators(); drawWheel();
    });
  });
}

/* ---------------- rendering: chain ---------------- */
function renderChain(){
  chainTrack.innerHTML = '';
  chain.forEach((b, i)=>{
    if(i>0){
      const conn = document.createElement('div');
      conn.className = 'chain-connector';
      chainTrack.appendChild(conn);
    }
    const node = document.createElement('div');
    node.className = 'block-node' + (b.genesis ? ' genesis':'');
    node.innerHTML = `
      <div class="block-card" data-h="${b.height}">
        <div class="h">#${b.height} ${b.genesis?'· genesis':''}</div>
        <div class="p">${b.proposer}</div>
        <div class="p">${b.hash.slice(0,8)}</div>
      </div>`;
    node.querySelector('.block-card').addEventListener('click', ()=>openInspector(b));
    chainTrack.appendChild(node);
  });
  chainTrack.scrollLeft = chainTrack.scrollWidth;
}

function openInspector(b){
  inspector.hidden = false;
  inspectorBody.innerHTML = `
    <div class="row"><span>Tinggi blok</span><span>#${b.height}</span></div>
    <div class="row"><span>Hash</span><span>${b.hash}</span></div>
    <div class="row"><span>Hash induk</span><span>${b.parent}</span></div>
    <div class="row"><span>Proposer</span><span>${b.proposer}</span></div>
    <div class="row"><span>Attestation</span><span>${b.attesters.length ? b.attesters.join(', ') : '—'}</span></div>
    <div class="row"><span>Waktu</span><span>${b.ts}</span></div>`;
  inspector.scrollIntoView({behavior:'smooth', block:'nearest'});
}

/* ---------------- the wheel (SVG conic arcs weighted by stake) ---------------- */
function polar(cx,cy,r,angleDeg){
  const a = (angleDeg-90) * Math.PI/180;
  return [cx + r*Math.cos(a), cy + r*Math.sin(a)];
}

function drawWheel(){
  const active = validators.filter(v=>v.status==='active');
  const total = active.reduce((s,v)=>s+v.stake,0) || 1;
  const cx=140, cy=140, r=120;
  let angle = 0;
  let svg = '';
  active.forEach(v=>{
    const sweep = (v.stake/total) * 360;
    const [x1,y1] = polar(cx,cy,r,angle);
    const [x2,y2] = polar(cx,cy,r,angle+sweep);
    const large = sweep > 180 ? 1 : 0;
    svg += `<path d="M${cx},${cy} L${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)} Z"
              fill="${v.color}" opacity="0.88" stroke="#0B0E14" stroke-width="2" data-id="${v.id}"></path>`;
    angle += sweep;
  });
  svg += `<circle cx="${cx}" cy="${cy}" r="36" fill="#0B0E14" stroke="#232D42" stroke-width="1.5"></circle>`;
  wheelSvg.innerHTML = svg;
  wheelSvg.style.transform = 'rotate(0deg)';
  wheelSvg.dataset.activeOrder = JSON.stringify(active.map(v=>({id:v.id, stake:v.stake})));
}

/* weighted pick among active validators */
function weightedPick(){
  const active = validators.filter(v=>v.status==='active');
  const total = active.reduce((s,v)=>s+v.stake,0);
  let r = Math.random()*total;
  for(const v of active){
    if(r < v.stake) return v;
    r -= v.stake;
  }
  return active[active.length-1];
}

/* compute the rotation angle so the pointer lands within the chosen validator's arc */
function angleForValidator(v){
  const active = validators.filter(x=>x.status==='active');
  const total = active.reduce((s,x)=>s+x.stake,0);
  let angle = 0;
  for(const x of active){
    const sweep = (x.stake/total)*360;
    if(x.id === v.id){
      return angle + sweep/2; // midpoint of its slice
    }
    angle += sweep;
  }
  return 0;
}

/* ---------------- round flow ---------------- */
async function runRound(){
  if(busy) return;
  if(validators.filter(v=>v.status==='active').length < 2){
    log('Tidak cukup validator aktif untuk mencapai konsensus.', 'slash');
    return;
  }
  busy = true;
  $('#btnPropose').disabled = true;
  roundLabel.textContent = `Ronde ${round}`;
  wheelResult.innerHTML = 'Mengocok undian berbobot stake…';
  attestRow.innerHTML = '';
  renderValidators();

  const chosen = weightedPick();
  const targetAngle = angleForValidator(chosen);
  // spin: several full turns + land on target, pointer is at top (0deg)
  const spins = 4;
  const finalRotation = spins*360 + (360 - targetAngle);
  wheelSvg.style.transform = `rotate(${finalRotation}deg)`;

  await wait(2500);

  wheelResult.innerHTML = `Proposer terpilih: <span class="picked">${chosen.name}</span>`;
  log(`Validator <b>${chosen.name}</b> terpilih sebagai proposer (bobot stake ${chosen.stake}).`, 'gold');
  renderValidators(chosen.id);

  await wait(400);

  // small chance proposer is offline / misses slot -> gets minor penalty, no slash
  const missedSlot = Math.random() < 0.06;
  if(missedSlot){
    log(`${chosen.name} tidak merespons tepat waktu — slot dilewati, tidak ada blok baru ronde ini.`, 'slash');
    wheelResult.innerHTML += ' <br><span style="color:var(--red)">slot terlewat</span>';
    busy = false; $('#btnPropose').disabled = false; round++; roundLabel.textContent = `Ronde ${round}`;
    return;
  }

  // build candidate block
  const prev = chain[chain.length-1];
  const block = {
    height: prev.height+1, hash: genHash(), parent: prev.hash,
    proposer: chosen.name, color: chosen.color, attesters: [], ts: nowLabel(), genesis:false
  };
  log(`${chosen.name} mengusulkan blok #${block.height} (${block.hash}).`, 'info');

  // attestation phase
  const others = validators.filter(v=>v.status==='active' && v.id!==chosen.id);
  attestRow.innerHTML = '';
  let attestedStake = chosen.stake; // proposer implicitly attests own block
  for(const v of others){
    const willAttest = Math.random() < 0.88; // most honest validators attest
    const chip = document.createElement('span');
    chip.className = `attest-chip ${willAttest ? 'yes':'no'}`;
    chip.textContent = `${v.name} ${willAttest ? '✓':'✕'}`;
    attestRow.appendChild(chip);
    if(willAttest){ attestedStake += v.stake; block.attesters.push(v.name); }
    await wait(180);
  }

  const total = totalActiveStake();
  const finalized = attestedStake / total >= (2/3);

  if(finalized){
    chosen.proposed += 1;
    chain.push(block);
    renderChain();
    log(`Blok #${block.height} <b>final</b> — ${((attestedStake/total)*100).toFixed(0)}% stake mengonfirmasi (≥66.7%).`, 'success');

    // rare: simulate a double-sign / equivocation event leading to a slash, to illustrate the mechanism
    if(Math.random() < 0.08){
      const culprit = others[Math.floor(Math.random()*others.length)];
      if(culprit){
        const penalty = Math.round(culprit.stake * 0.2);
        culprit.stake = Math.max(0, culprit.stake - penalty);
        culprit.slashCount += 1;
        if(culprit.stake <= 0 || culprit.slashCount >= 2) culprit.status = 'slashed';
        log(`⚠ ${culprit.name} terbukti melakukan equivocation (double-sign) — di-<b>slash</b> ${penalty} stake.`, 'slash');
      }
    }
  } else {
    log(`Blok #${block.height} <b>gagal final</b> — hanya ${((attestedStake/total)*100).toFixed(0)}% stake mengonfirmasi (&lt;66.7%).`, 'slash');
  }

  renderValidators();
  drawWheel();
  round++;
  busy = false;
  $('#btnPropose').disabled = false;
}

function wait(ms){ return new Promise(res=>setTimeout(res, ms)); }

/* ---------------- controls ---------------- */
function init(){
  seedValidators();
  seedChain();
  renderValidators();
  renderChain();
  drawWheel();
  $('#chainId').textContent = Math.floor(1000+Math.random()*9000);
  log('Simulasi siap. Klik "Mulai ronde" untuk mengundi proposer blok berikutnya.', 'info');

  $('#btnPropose').addEventListener('click', runRound);

  $('#btnReset').addEventListener('click', ()=>{
    if(busy) return;
    seedValidators(); seedChain(); round = 1;
    renderValidators(); renderChain(); drawWheel();
    wheelResult.innerHTML = ''; attestRow.innerHTML='';
    roundLabel.textContent = 'Ronde 1';
    inspector.hidden = true;
    eventLog.innerHTML = '';
    log('Chain direset ke blok genesis.', 'info');
  });

  $('#btnAddValidator').addEventListener('click', ()=>{
    if(busy) return;
    const name = prompt('Nama validator baru:', `Validator-${validators.length+1}`);
    if(!name) return;
    const stakeStr = prompt('Jumlah stake (angka):', '100');
    const stake = Math.max(1, parseInt(stakeStr,10) || 100);
    validators.push({ id:uid(), name, stake, color: PALETTE[validators.length % PALETTE.length], status:'active', proposed:0, slashCount:0 });
    renderValidators(); drawWheel();
    log(`Validator baru <b>${name}</b> bergabung dengan ${stake} stake.`, 'info');
  });

  $('#btnCloseInspector').addEventListener('click', ()=> inspector.hidden = true);
}

document.addEventListener('DOMContentLoaded', init);
