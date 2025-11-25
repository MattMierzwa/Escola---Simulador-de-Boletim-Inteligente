// === SONS ===
const audio = {
  click: document.getElementById('audio-click'),
  digitar: document.getElementById('audio-digitar'),
  aprovado: document.getElementById('audio-aprovado'),
  reprovado: document.getElementById('audio-reprovado'),
  erro: document.getElementById('audio-erro')
};
function playAudio(name) {
  if(audio[name]) {
    audio[name].currentTime = 0;
    audio[name].play();
  }
}

// === PARTICULAS DE "GIZ/POEIRA" ===
const canvas = document.getElementById("bg-particles");
const ctx = canvas.getContext("2d");
let particles = [];
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);

// Partícula estilo giz
class Dust {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.radius = Math.random() * 2.2 + 0.4;
    this.alpha = Math.random() * 0.22 + .07;
    this.dx = (Math.random() - 0.52) * 0.3;
    this.dy = (Math.random() - 0.52) * 0.22;
  }
  move() {
    this.x += this.dx;
    this.y += this.dy;
    if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) this.reset();
  }
  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2, false);
    ctx.shadowColor = "#fffda5";
    ctx.shadowBlur = 5;
    ctx.fillStyle = "#fffbe3";
    ctx.fill();
    ctx.restore();
  }
}
function animateParticles() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  particles.forEach(p => { p.move(); p.draw();});
  requestAnimationFrame(animateParticles);
}
function initParticles() {
  let nP = Math.max(48, Math.floor(window.innerWidth * window.innerHeight / 12800));
  particles = [];
  for(let i=0;i<nP;i++) particles.push(new Dust());
}
window.addEventListener('resize', ()=> {resizeCanvas(); initParticles();});
resizeCanvas(); initParticles(); animateParticles();

// === TEMA CLARO/ESCURO ===
const modeButton = document.getElementById('toggle-mode');
function setMode(isLight) {
  if(isLight)
    document.documentElement.setAttribute('data-mode', 'light');
  else
    document.documentElement.removeAttribute('data-mode');
  localStorage.setItem('boletim_mode', isLight ? 'light' : 'dark');
}
modeButton.addEventListener('click', () => {
  playAudio('click');
  let nowLight = document.documentElement.getAttribute('data-mode') === 'light';
  setMode(!nowLight);
});
(function(){
  let storage = localStorage.getItem('boletim_mode');
  setMode(storage === 'light');
})();

// === DISCIPLINAS ===
const disciplinasList = document.getElementById('disciplinas-list');
let disciplinas = [];
function criaDisciplinaObj(nome="Matemática") {
  return {
    nome,
    notas: Array(4).fill(""),
    faltas: "",
    id: Date.now() + Math.random()
  }
}
// Adiciona disciplina visual e JS
function renderDisciplinas() {
  disciplinasList.innerHTML = "";
  disciplinas.forEach((disc,idx) => {
    let div = document.createElement('div');
    div.className = "disciplina";
    div.dataset.id = disc.id;
    div.innerHTML = `
      <input type="text" class="input-nome" value="${disc.nome}" maxlength="32" spellcheck="false" title="Nome da disciplina">
      <label>Notas:</label>
      ${disc.notas.map((n,i)=>`<input type="number" min="0" max="10" step=".01" value="${n}" class="input-nota" data-idx="${i}" inputmode="decimal" placeholder="N${i+1}" required>`).join('')}
      <label>Faltas:</label>
      <input type="number" class="input-faltas" min="0" max="366" placeholder="Faltas" value="${disc.faltas}">
      <button type="button" class="remove-disc" title="Remover disciplina">✖</button>
    `;
    disciplinasList.appendChild(div);
  });
  ativaEventosInputs();
}
function ativaEventosInputs() {
  // Digitação som
  disciplinasList.querySelectorAll('.input-nota, .input-faltas, .input-nome').forEach(inp => {
    inp.oninput = () => { 
      if(inp.classList.contains('input-nota') || inp.classList.contains('input-faltas'))
        playAudio('digitar');
      salvaInputs();
    };
  });
  // Remover disciplina
  disciplinasList.querySelectorAll('.remove-disc').forEach((btn,idx) => {
    btn.onclick = () => {
      playAudio('click');
      disciplinas.splice(idx,1);
      renderDisciplinas();
    }
  });
}
// Adicionar disciplina
document.getElementById('add-disciplina').onclick = ()=>{
  playAudio('click');
  disciplinas.push(criaDisciplinaObj("Nova Disciplina"));
  renderDisciplinas();
};
// Resetar tudo
document.getElementById('reset-tudo').onclick = ()=>{
  playAudio('click');
  if(confirm('Deseja mesmo resetar todas as disciplinas?')) {
    disciplinas = [criaDisciplinaObj()];
    renderDisciplinas();
    document.getElementById('resultados-area').classList.add('hidden');
  }
};

// Salvar inputs -> Atualiza array disciplinas
function salvaInputs() {
  disciplinasList.querySelectorAll('.disciplina').forEach((div, idx)=>{
    let inputs = div.querySelectorAll('input');
    disciplinas[idx].nome = inputs[0].value || `Disciplina ${idx+1}`;
    disciplinas[idx].notas = [1,2,3,4].map(i => inputs[i].value);
    disciplinas[idx].faltas = inputs[5].value;
  });
}

// ==== CALCULO E RESULTADOS ====
const form = document.getElementById("boletim-form");
const resultadosArea = document.getElementById("resultados-area");
const resultadosList = document.getElementById("resultados-list");

const TOTAL_AULAS = 200;
const MEDIA_APROVACAO = 6.0;
const PRESENCA_MIN = 75;

form.onsubmit = function(ev){
  ev.preventDefault();
  salvaInputs();

  let resultados = [];
  let erro = false;
  
  disciplinas.forEach((disc,i) => {
    let notas = disc.notas.map(x=>Number(x));
    let faltas = Number(disc.faltas);
    let nome = disc.nome || `Disciplina ${i+1}`;
    
    // Validação
    let anyNotaInvalida = disc.notas.some(x=>x=="" || isNaN(x) || x<0 || x>10 );
    let faltaInvalida = disc.faltas==="" || isNaN(faltas) || faltas<0 || faltas>TOTAL_AULAS*1.1;
    if(anyNotaInvalida || faltaInvalida) {
      erro = true;
      playAudio('erro');
      alert(`Valores inválidos para "${nome}".\nNotas devem ser de 0 a 10 e faltas não podem ser negativas nem ultrapassar o total de aulas.`);
      return;
    }
    // Cálculos
    let mediaFinal = notas.reduce((a,b)=>a+b,0) / notas.length;
    let presenca = 100 - (faltas/TOTAL_AULAS)*100;
    presenca = Math.max(0,Math.min(100,presenca));
    
    let resultado, motivoMsg = "";
    if(presenca < PRESENCA_MIN) {
      resultado = "reprovado";
      motivoMsg = "🚫 Reprovado por <b>falta</b>!";
    }
    else if(mediaFinal >= MEDIA_APROVACAO) {
      resultado = "aprovado";
      motivoMsg = "Parabéns, aprovado!";
    }
    else if(mediaFinal >= 4.5) {
      resultado = "recuperacao";
      motivoMsg = "Em recuperação.";
    }
    else {
      resultado = "reprovado";
      motivoMsg = "Reprovado por <b>nota</b>.";
    }
    resultados.push({
      nome, mediaFinal, presenca, resultado, faltas, motivoMsg
    });
  });

  if(erro) return;

  renderResultados(resultados);
};
function renderResultados(resultadoArray) {
  resultadosList.innerHTML = "";
  
  let temReprovadoPorFalta = false;

  resultadoArray.forEach(res=>{
    let resultDiv = document.createElement('div');
    resultDiv.className = "result-disciplina";

    // Barra de progresso de notas
    let nota = Math.round(res.mediaFinal*100)/100;
    let notaPerc = Math.min(100,Math.max(0, (nota/10)*100 ));
    let corNota = res.resultado==="aprovado"?"#4fe62f": res.resultado==="recuperacao"?"#efc800":"#f1452f";
    // Presença
    let presencaPerc = Math.round(res.presenca);
    let corPres = presencaPerc>=PRESENCA_MIN?"#329e3b":presencaPerc>60?"#ffc255":"#d02808";
    // RESULTADO FINAL
    resultDiv.innerHTML = `
      <span class="result-nome">${res.nome}</span>
      <div class="result-bar">
        <label class="result-label">Média:</label>
        <div class="progress-back"><div class="progress-bar" style="background:${corNota}; width:${notaPerc}%;"></div></div>
        <span class="result-label">${nota}</span>
      </div>
      <div class="result-bar">
        <label class="result-label">Presença:</label>
        <div class="progress-back"><div class="progress-bar" style="background:${corPres}; width:${presencaPerc}%;"></div></div>
        <span class="result-label">${presencaPerc}%</span>
      </div>
      <span class="result-final ${res.resultado}">${res.resultado==="aprovado"?"Aprovado":"Recuperação"}</span>
      <span class="result-mensagem${res.presenca<PRESENCA_MIN?' result-mensagem-presenca':''}">${res.motivoMsg}</span>
    `;
    if(res.resultado==="reprovado" && res.presenca<PRESENCA_MIN)
      temReprovadoPorFalta = true;
    // Add em tela
    resultadosList.appendChild(resultDiv);
  });

  resultadosArea.classList.remove('hidden');
  resultadosArea.scrollIntoView({behavior:'smooth',block:'center'});
  
  // Sons finais (só 1 vez o som!)
  if(temReprovadoPorFalta) {
    playAudio('reprovado');
    setTimeout(()=>{
      alert('ATENÇÃO: Houve reprovação por falta.\n⚠️ Frequência abaixo do mínimo exigido!');
    },50);
  } else if(resultadoArray.some(r=>r.resultado==="aprovado")) {
    playAudio('aprovado');
  } else {
    playAudio('reprovado');
  }
}

// === INICIALIZAÇÃO ===
function iniciarPadrao() {
  if(disciplinas.length===0) {
    disciplinas = [
      criaDisciplinaObj("Matemática"),
      criaDisciplinaObj("Português"),
    ];
  }
  renderDisciplinas();
  resultadosArea.classList.add('hidden');
}
iniciarPadrao();

// === CLIQUES COM SONS ===
document.querySelectorAll("button").forEach(btn=>{
  btn.addEventListener('mousedown',()=>playAudio('click'),false);
});

// ==== EXEMPLOS DE SONS (Coloque seus arquivos na pasta 'sounds') ====
// click.wav         -- Clique botão
// digitar.wav       -- Digitar número
// aprovado.wav      -- Efeito "ponto positivo"
// reprovado.wav     -- Efeito "desapontado" ou alerta de falta
// erro.wav          -- Efeito erro ou valor inválido

// ==== SVG dos ÍCONES ESCOLARES ====
// Substitua os ... de cada background:url na style.css por SVGs dataURI reais para régua, lápis, livro, mochila.
// Eles já estão animados via CSS!