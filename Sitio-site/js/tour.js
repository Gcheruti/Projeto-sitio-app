/* Tour guiado do Sítio dos Coelhos */
(function () {
  var PASSOS = [
    { alvo: null, icone: '✦', titulo: 'Boas-vindas ao Sítio', texto: 'Um passeio rápido para você saber onde fica cada coisa. Leva menos de um minuto.' },
    { alvo: '.menu, .menu-botao', icone: '☾', titulo: 'Caminhos do sítio', texto: 'Por este menu você chega a qualquer parte: restaurante, eventos, espaços e agendamento.' },
    { alvo: '#agenda', icone: '✧', titulo: 'Agenda', texto: 'Veja as próximas datas de eventos, rituais e cursos. Clique num dia do calendário para saber mais.' },
    { alvo: '#restaurante', icone: '❦', titulo: 'Restaurante', texto: 'O coração do sítio: comida feita com ervas, flores e ingredientes da nossa terra.' },
    { alvo: '#eventos', icone: '✶', titulo: 'Eventos', texto: 'Celebrações da Roda do Ano, luas e encontros especiais. Acompanhe o que vem por aí.' },
    { alvo: '#espacos', icone: '☽', titulo: 'Nossos espaços', texto: 'Casa da Bruxa, Gruta, Labirinto de Hécate, espaço de rituais e a Cosmória. Toque em cada um para ver fotos.' },
    { alvo: '#sobre', icone: '❧', titulo: 'Nossa proposta', texto: 'Conheça a bruxaria natural que inspira o sítio e o jeito como recebemos quem chega.' },
    { alvo: '#agendar', icone: '✺', titulo: 'Agende sua visita', texto: 'Escolha a data e envie seu pedido. Você pode rever este tour quando quiser pelo menu.', final: 'Agendar minha visita' }
  ];
  var CHAVE = 'sitio-tour-visto';
  var css = '\
.tour-veu{position:fixed;inset:0;z-index:1000;background:rgba(10,16,10,.72);transition:opacity .3s}\
.tour-foco{position:absolute;z-index:1001;border:2px solid var(--ouro,#c9a55a);border-radius:16px;box-shadow:0 0 0 9999px rgba(10,16,10,.72),0 0 0 6px rgba(201,165,90,.25),0 0 28px rgba(201,165,90,.45);pointer-events:none;transition:all .35s ease}\
.tour-balao{position:absolute;z-index:1002;width:min(340px,calc(100vw - 32px));background:#1d2a1c;color:#f3ecdc;border:1px solid rgba(201,165,90,.45);border-radius:16px;padding:1.1rem 1.2rem 1rem;box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:Lora,Georgia,serif;transition:top .35s,left .35s}\
.tour-cab{display:flex;align-items:center;gap:.55rem}\
.tour-cab .ic{color:#c9a55a;font-size:1.2rem}\
.tour-cab h3{flex:1;margin:0;font-family:"Cormorant Garamond",serif;font-size:1.45rem;color:#f3ecdc}\
.tour-cab .cont{font-size:.75rem;opacity:.6}\
.tour-balao p{margin:.5rem 0 1rem;font-size:.92rem;line-height:1.55;opacity:.88}\
.tour-acoes{display:flex;align-items:center;gap:.6rem}\
.tour-acoes .pular{margin-right:auto;background:none;border:0;color:#f3ecdc;opacity:.55;cursor:pointer;font:inherit;font-size:.85rem}\
.tour-acoes .voltar{background:none;border:0;color:#f3ecdc;font-size:1.2rem;cursor:pointer;padding:.2rem .5rem}\
.tour-acoes .prox{background:#c9a55a;color:#1d2a1c;border:0;border-radius:999px;padding:.5rem 1.2rem;font:600 .95rem Lora,serif;cursor:pointer}\
.tour-acoes .prox:hover{filter:brightness(1.08)}\
.tour-pontos{display:flex;gap:5px;justify-content:center;margin-top:.8rem}\
.tour-pontos i{width:6px;height:6px;border-radius:50%;background:rgba(243,236,220,.25)}\
.tour-pontos i.on{background:#c9a55a}';
  var i = 0, veu, foco, balao;

  function montar() {
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    veu = document.createElement('div'); veu.className = 'tour-veu';
    foco = document.createElement('div'); foco.className = 'tour-foco';
    balao = document.createElement('div'); balao.className = 'tour-balao';
    balao.setAttribute('role', 'dialog'); balao.setAttribute('aria-live', 'polite');
    document.body.append(veu, foco, balao);
    document.addEventListener('keydown', function (e) {
      if (!veu.isConnected || veu.hidden) return;
      if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowRight') ir(i + 1); else if (e.key === 'ArrowLeft') ir(i - 1);
    });
    window.addEventListener('resize', function () { if (!veu.hidden) posicionar(); });
  }
  function alvoVisivel(sel) {
    if (!sel) return null;
    var els = document.querySelectorAll(sel);
    for (var k = 0; k < els.length; k++) if (els[k].offsetParent !== null) return els[k];
    return null;
  }
  function posicionar() {
    var p = PASSOS[i], el = alvoVisivel(p.alvo), sx = window.scrollX, sy = window.scrollY;
    var bw = balao.offsetWidth, bh = balao.offsetHeight, vw = innerWidth, vh = innerHeight;
    if (!el) {
      foco.style.cssText = 'display:none'; veu.style.opacity = 1;
      balao.style.left = sx + (vw - bw) / 2 + 'px'; balao.style.top = sy + (vh - bh) / 2 + 'px'; return;
    }
    veu.style.opacity = 0;
    var r = el.getBoundingClientRect(), pad = 8;
    var h = Math.min(r.height, vh * 0.55);
    foco.style.cssText = 'display:block;left:' + (r.left + sx - pad) + 'px;top:' + (r.top + sy - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (h + pad * 2) + 'px';
    var top = r.top + h + pad + 14;
    if (top + bh > vh) top = Math.max(16, r.top - pad - 14 - bh);
    if (top < 16 || top + bh > vh) top = vh - bh - 16;
    var left = Math.min(Math.max(16, r.left + r.width / 2 - bw / 2), vw - bw - 16);
    balao.style.left = left + sx + 'px'; balao.style.top = top + sy + 'px';
  }
  function render() {
    var p = PASSOS[i], ult = i === PASSOS.length - 1, pontos = '';
    for (var k = 0; k < PASSOS.length; k++) pontos += '<i class="' + (k === i ? 'on' : '') + '"></i>';
    balao.innerHTML = '<div class="tour-cab"><span class="ic">' + p.icone + '</span><h3>' + p.titulo + '</h3><span class="cont">' + (i + 1) + ' de ' + PASSOS.length + '</span></div>' +
      '<p>' + p.texto + '</p><div class="tour-acoes">' + (ult ? '<span style="margin-right:auto"></span>' : '<button class="pular">Pular</button>') +
      (i > 0 ? '<button class="voltar" aria-label="Voltar">←</button>' : '') +
      '<button class="prox">' + (ult ? (p.final || 'Concluir') : 'Próximo') + '</button></div><div class="tour-pontos">' + pontos + '</div>';
    var b = balao.querySelector('.pular'); if (b) b.onclick = fechar;
    b = balao.querySelector('.voltar'); if (b) b.onclick = function () { ir(i - 1); };
    balao.querySelector('.prox').onclick = function () { ult ? concluir() : ir(i + 1); };
  }
  function ir(n) {
    if (n < 0 || n >= PASSOS.length) return;
    i = n; render();
    var el = alvoVisivel(PASSOS[i].alvo);
    if (el && PASSOS[i].alvo.charAt(0) === '#') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(posicionar, 450);
    } else if (!el || i === 1) { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(posicionar, 350); }
    posicionar();
    balao.querySelector('.prox').focus({ preventScroll: true });
  }
  function fechar() {
    veu.hidden = foco.hidden = balao.hidden = true;
    try { localStorage.setItem(CHAVE, '1'); } catch (e) {}
  }
  function concluir() { fechar(); var a = document.getElementById('agendar'); if (a) a.scrollIntoView({ behavior: 'smooth' }); }
  function iniciar() {
    if (!veu) montar();
    veu.hidden = foco.hidden = balao.hidden = false; ir(0);
  }
  window.SitioTour = { iniciar: iniciar };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tour]'); if (t) { e.preventDefault(); iniciar(); }
  });
  window.addEventListener('load', function () {
    var visto = false; try { visto = localStorage.getItem(CHAVE); } catch (e) {}
    if (!visto && document.getElementById('agendar')) setTimeout(iniciar, 800);
  });
})();
