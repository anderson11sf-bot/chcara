/* ============================================================================
 * dockLateral.js — BOTÃO FLUTUANTE, MÓVEL E RETRÁTIL "GUIA DO PARAÍSO"
 * ----------------------------------------------------------------------------
 * - Pulso suave contínuo para chamar atenção na Hero.
 * - Arrastável para qualquer ponto da tela (mouse e toque), com posição salva.
 * - 1 clique/toque abre a lista completa (apenas o item selecionado fica azul).
 * - Ao escolher um item da lista, o menu fecha e recolhe para uma bolinha.
 * - 2 cliques/toques seguidos no botão recolhem para a bolinha (ou restauram).
 * - Ao apertar na bolinha de novo, abre o menu completo; ao subir até a Hero,
 *   volta automaticamente para o botão escrito "Guia do Paraíso".
 * ==========================================================================*/

import config from '../config.js';
import { icone } from './icones.js';
import { irPara } from './scroll.js';
import { ativarModoContato } from './secoes.js';
import { montarLinkWhatsApp } from './whatsapp.js';
import { clamp, lerStorage, gravarStorage } from './utils.js';

const CHAVE_POSICAO = 'pd-guia-pos-v1';
const LIMIAR_ARRASTE = 6;
const MARGEM = 10;
const JANELA_DUPLO_TOQUE_MS = 320;

let dockEl = null;
let gatilhoEl = null;
let painelEl = null;
let iniciado = false;
let aberto = false;
let minimizado = false;
let pos = null;

function obterItensDock() {
  const earthUrl = config.propriedades?.earthLink || config.localizacao?.earthLink;
  const igUrl = config.redes?.instagram || 'https://www.instagram.com/paraisodasaguas_sjc/';
  const waUrl = montarLinkWhatsApp('faleConosco');

  return [
    { id: 'imagens', rotulo: 'Imagens locais', icone: 'imagem', alvo: '#efeito-paraiso .carrossel-profundidade' },
    { id: 'video', rotulo: 'Vídeo local', icone: 'video', alvo: '#efeito-paraiso' },
    { id: 'localizacao', rotulo: 'Localização', icone: 'pin', alvo: '#localizacao' },
    { id: 'earth', rotulo: 'Google Earth', icone: 'globo', href: earthUrl, externo: true },
    { id: 'projetos', rotulo: 'Projetos', icone: 'casa', alvo: '#possibilidades' },
    { id: 'sjc', rotulo: 'São José dos Campos', icone: 'cidade', alvo: '#sao-jose' },
    { id: 'infra', rotulo: 'Infraestrutura', icone: 'fibra', alvo: '#infraestrutura' },
    { id: 'whatsapp', rotulo: 'Fale conosco', icone: 'chat', href: waUrl, externo: true },
    { id: 'visita', rotulo: 'Agendar visita', icone: 'calendario', alvo: '#contato', modoForm: 'visita' },
    { id: 'precadastro', rotulo: 'Pré-cadastro de reserva', icone: 'precadastro', alvo: '#contato', modoForm: 'precadastro' },
    { id: 'instagram', rotulo: 'Instagram', icone: 'instagram', href: igUrl, externo: true }
  ];
}

function definirSelecionado(itemId) {
  if (!painelEl) return;
  painelEl.querySelectorAll('.dock-lateral__item').forEach((el) => {
    el.classList.toggle('selecionado', el.dataset.dockId === itemId);
  });
}

function aplicarPosicao(x, y) {
  if (!dockEl) return;
  pos = { x: Math.round(x), y: Math.round(y) };
  dockEl.classList.add('dock-lateral--movido');
  dockEl.style.left = `${pos.x}px`;
  dockEl.style.top = `${pos.y}px`;
  dockEl.style.right = 'auto';
  dockEl.style.bottom = 'auto';
}

function manterDentroDaTela() {
  if (!dockEl || !pos) return;
  const w = dockEl.offsetWidth || (minimizado ? 36 : 130);
  const h = dockEl.offsetHeight || 36;
  const maxX = Math.max(MARGEM, window.innerWidth - w - MARGEM);
  const maxY = Math.max(MARGEM, window.innerHeight - h - MARGEM);
  const nx = clamp(pos.x, MARGEM, maxX);
  const ny = clamp(pos.y, MARGEM, maxY);
  aplicarPosicao(nx, ny);
}

function garantirPainelVisivelNaTela() {
  if (!dockEl || !painelEl) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pW = painelEl.offsetWidth || 268;
  const pH = painelEl.offsetHeight || 420;
  const rect = dockEl.getBoundingClientRect();

  let targetLeft = rect.left;
  if (targetLeft + pW > vw - MARGEM) {
    targetLeft = Math.max(MARGEM, vw - pW - MARGEM);
  }
  let targetTop = rect.top;
  if (targetTop + pH > vh - MARGEM) {
    targetTop = Math.max(MARGEM + 54, vh - pH - MARGEM);
  }
  if (targetTop < MARGEM + 54) {
    targetTop = MARGEM + 54;
  }

  dockEl.classList.add('dock-lateral--movido');
  dockEl.style.left = `${Math.round(targetLeft)}px`;
  dockEl.style.top = `${Math.round(targetTop)}px`;
}

function aplicarMinimizado(valor) {
  minimizado = Boolean(valor);
  dockEl?.classList.toggle('dock-lateral--minimizado', minimizado);
  if (gatilhoEl) {
    gatilhoEl.setAttribute(
      'aria-label',
      minimizado
        ? 'Abrir Guia do Paraíso'
        : 'Guia do Paraíso — toque para abrir ou toque 2x para recolher'
    );
  }
  if (pos) manterDentroDaTela();
}

function abrirMenu() {
  if (!dockEl || !painelEl || aberto) return;
  aberto = true;
  if (minimizado) aplicarMinimizado(false);
  dockEl.classList.add('dock-lateral--aberto');
  painelEl.hidden = false;
  gatilhoEl?.setAttribute('aria-expanded', 'true');
  garantirPainelVisivelNaTela();
}

function fecharMenu() {
  if (!dockEl || !painelEl || !aberto) return;
  aberto = false;
  dockEl.classList.remove('dock-lateral--aberto');
  painelEl.hidden = true;
  gatilhoEl?.setAttribute('aria-expanded', 'false');
  if (pos) {
    aplicarPosicao(pos.x, pos.y);
    manterDentroDaTela();
  } else {
    dockEl.classList.remove('dock-lateral--movido');
    dockEl.style.left = '';
    dockEl.style.top = '';
  }
}

export function iniciarDockLateral() {
  if (iniciado || typeof document === 'undefined') return null;
  iniciado = true;

  dockEl = document.createElement('aside');
  dockEl.id = 'dock-lateral';
  dockEl.className = 'dock-lateral';
  dockEl.setAttribute('aria-label', 'Guia do Paraíso');

  gatilhoEl = document.createElement('button');
  gatilhoEl.type = 'button';
  gatilhoEl.id = 'dock-lateral-gatilho';
  gatilhoEl.className = 'dock-lateral__gatilho';
  gatilhoEl.setAttribute('aria-expanded', 'false');
  gatilhoEl.setAttribute('aria-controls', 'dock-lateral-painel');

  const icGatilho = document.createElement('span');
  icGatilho.className = 'dock-lateral__gatilho-icone';
  icGatilho.innerHTML = icone('globo', { tamanho: 16 });

  const txtGatilho = document.createElement('span');
  txtGatilho.className = 'dock-lateral__gatilho-texto';
  txtGatilho.textContent = 'Guia do Paraíso';

  gatilhoEl.appendChild(icGatilho);
  gatilhoEl.appendChild(txtGatilho);
  dockEl.appendChild(gatilhoEl);

  painelEl = document.createElement('nav');
  painelEl.id = 'dock-lateral-painel';
  painelEl.className = 'dock-lateral__painel';
  painelEl.hidden = true;
  painelEl.setAttribute('aria-label', 'Atalhos do projeto');

  const topo = document.createElement('div');
  topo.className = 'dock-lateral__topo';

  const titulo = document.createElement('span');
  titulo.className = 'dock-lateral__titulo';
  titulo.textContent = 'Guia do Paraíso';

  const btnFechar = document.createElement('button');
  btnFechar.type = 'button';
  btnFechar.className = 'dock-lateral__fechar';
  btnFechar.setAttribute('aria-label', 'Fechar guia');
  btnFechar.textContent = '✕';

  topo.appendChild(titulo);
  topo.appendChild(btnFechar);
  painelEl.appendChild(topo);

  const lista = document.createElement('div');
  lista.className = 'dock-lateral__lista';

  const itens = obterItensDock();

  for (const item of itens) {
    const a = document.createElement('a');
    a.className = 'dock-lateral__item';
    a.dataset.dockId = item.id;

    if (item.externo && item.href) {
      a.href = item.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    } else {
      a.href = item.alvo || '#hero';
    }

    const icSpan = document.createElement('span');
    icSpan.className = 'dock-lateral__icone';
    icSpan.innerHTML = icone(item.icone, { tamanho: 16 });

    const txtSpan = document.createElement('span');
    txtSpan.className = 'dock-lateral__rotulo';
    txtSpan.textContent = item.rotulo;

    a.appendChild(icSpan);
    a.appendChild(txtSpan);

    a.addEventListener('click', (ev) => {
      definirSelecionado(item.id);
      fecharMenu();
      // Pequeno intervalo para exibir o botão fechando em transição suave até a bolinha
      setTimeout(() => aplicarMinimizado(true), 60);

      if (item.externo) return;

      ev.preventDefault();
      if (item.modoForm) {
        ativarModoContato(item.modoForm, { focar: true });
      }

      const alvoEl = item.alvo ? document.querySelector(item.alvo) : null;
      if (alvoEl) {
        irPara(alvoEl, -20);
      }
    });

    lista.appendChild(a);
  }

  painelEl.appendChild(lista);
  dockEl.appendChild(painelEl);
  document.body.appendChild(dockEl);

  aplicarMinimizado(false);

  const salva = lerStorage(CHAVE_POSICAO, null);
  if (salva && typeof salva.x === 'number' && typeof salva.y === 'number') {
    aplicarPosicao(salva.x, salva.y);
    manterDentroDaTela();
  }

  // Arraste livre para qualquer ponto da tela
  let arrastando = false;
  let moveu = false;
  let ponteiroId = null;
  let inicio = { x: 0, y: 0 };
  let offset = { x: 0, y: 0 };

  gatilhoEl.addEventListener('pointerdown', (ev) => {
    if (ev.button !== undefined && ev.button !== 0) return;
    ponteiroId = ev.pointerId;
    try { gatilhoEl.setPointerCapture?.(ev.pointerId); } catch {}

    const rect = dockEl.getBoundingClientRect();
    offset = { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    inicio = { x: ev.clientX, y: ev.clientY };
    arrastando = true;
    moveu = false;
  });

  window.addEventListener('pointermove', (ev) => {
    if (!arrastando || ev.pointerId !== ponteiroId) return;
    const dx = ev.clientX - inicio.x;
    const dy = ev.clientY - inicio.y;
    if (!moveu && Math.hypot(dx, dy) < LIMIAR_ARRASTE) return;

    moveu = true;
    dockEl.classList.add('arrastando');

    const w = dockEl.offsetWidth || (minimizado ? 36 : 130);
    const h = dockEl.offsetHeight || 36;
    const nx = clamp(ev.clientX - offset.x, MARGEM, Math.max(MARGEM, window.innerWidth - w - MARGEM));
    const ny = clamp(ev.clientY - offset.y, MARGEM, Math.max(MARGEM, window.innerHeight - h - MARGEM));
    aplicarPosicao(nx, ny);
  }, { passive: true });

  const finalizarArraste = (ev) => {
    if (!arrastando || ev.pointerId !== ponteiroId) return;
    try { gatilhoEl.releasePointerCapture?.(ev.pointerId); } catch {}
    arrastando = false;
    ponteiroId = null;
    dockEl.classList.remove('arrastando');
    if (moveu && pos) {
      gravarStorage(CHAVE_POSICAO, pos);
    }
  };
  window.addEventListener('pointerup', finalizarArraste);
  window.addEventListener('pointercancel', finalizarArraste);

  window.addEventListener('resize', () => {
    if (aberto) fecharMenu();
    else if (pos) manterDentroDaTela();
  }, { passive: true });

  // 1 toque: abre o menu (inclusive na bolinha). 2 toques seguidos: recolhe p/ bolinha / restaura.
  let ultimoToque = 0;
  gatilhoEl.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (moveu) {
      ev.preventDefault();
      moveu = false;
      return;
    }

    const agora = Date.now();
    if (agora - ultimoToque <= JANELA_DUPLO_TOQUE_MS) {
      ultimoToque = 0;
      const vaiMinimizar = !minimizado;
      fecharMenu();
      setTimeout(() => aplicarMinimizado(vaiMinimizar), 30);
      return;
    }
    ultimoToque = agora;

    if (aberto) {
      fecharMenu();
    } else {
      abrirMenu();
    }
  });

  btnFechar.addEventListener('click', (ev) => {
    ev.stopPropagation();
    fecharMenu();
  });

  document.addEventListener('click', (ev) => {
    if (aberto && !dockEl.contains(ev.target)) {
      fecharMenu();
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && aberto) {
      fecharMenu();
    }
  });

  // Se o visitante subir de volta até a Hero, volta a exibir o texto "Guia do Paraíso"
  const heroEl = document.getElementById('hero');
  if (heroEl && 'IntersectionObserver' in window) {
    let saiuDaHero = false;
    const obsHero = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          saiuDaHero = true;
        } else if (saiuDaHero && !aberto && minimizado) {
          saiuDaHero = false;
          aplicarMinimizado(false);
        }
      }
    }, { threshold: 0.45 });
    obsHero.observe(heroEl);
  }

  // ScrollSpy: acende em azul apenas a seção visível atualmente
  if ('IntersectionObserver' in window) {
    const mapaSecoes = [
      ['#efeito-paraiso', 'video'],
      ['#infraestrutura', 'infra'],
      ['#possibilidades', 'projetos'],
      ['#sao-jose', 'sjc'],
      ['#localizacao', 'localizacao'],
      ['#contato', 'visita']
    ];
    const obs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const par = mapaSecoes.find(([sel]) => entry.target.matches(sel));
          if (par) {
            const preAtivo = document.querySelector('.form-modo-tab[data-modo="precadastro"].ativo');
            const idAtivo = (par[1] === 'visita' && preAtivo) ? 'precadastro' : par[1];
            definirSelecionado(idAtivo);
          }
        }
      }
    }, { threshold: 0.45 });

    for (const [sel] of mapaSecoes) {
      const el = document.querySelector(sel);
      if (el) obs.observe(el);
    }
  }

  return dockEl;
}
