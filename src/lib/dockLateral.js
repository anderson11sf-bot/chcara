/* ============================================================================
 * dockLateral.js — DOCK LATERAL ESQUERDO FLUTUANTE E RETRÁTIL
 * ----------------------------------------------------------------------------
 * Exibe ícones compactos e transparentes na lateral esquerda.
 * No celular: passar o dedo revela o texto do botão sob o toque (ou deslizar
 * para a direita expande o menu completo) e tocar leva direto para a aba/link.
 * ==========================================================================*/

import config from '../config.js';
import { icone } from './icones.js';
import { irPara } from './scroll.js';
import { ativarModoContato } from './secoes.js';
import { montarLinkWhatsApp } from './whatsapp.js';

let dockEl = null;
let iniciado = false;
let timerFechar = null;

function obterItensDock() {
  const earthUrl = config.propriedades?.earthLink || config.localizacao?.earthLink;
  const igUrl = config.redes?.instagram || 'https://www.instagram.com/paraisodasaguas_sjc/';
  const waUrl = montarLinkWhatsApp('faleConosco');

  return [
    { rotulo: 'Imagens locais', icone: 'imagem', alvo: '#efeito-paraiso .carrossel-profundidade' },
    { rotulo: 'Vídeo local', icone: 'video', alvo: '#efeito-paraiso' },
    { rotulo: 'Localização', icone: 'pin', alvo: '#localizacao' },
    { rotulo: 'Google Earth', icone: 'globo', href: earthUrl, externo: true, destaque: true },
    { rotulo: 'Projetos', icone: 'casa', alvo: '#possibilidades' },
    { rotulo: 'São José dos Campos', icone: 'cidade', alvo: '#sao-jose' },
    { rotulo: 'Infraestrutura', icone: 'fibra', alvo: '#infraestrutura' },
    { rotulo: 'Fale conosco', icone: 'chat', href: waUrl, externo: true },
    { rotulo: 'Agendar visita', icone: 'calendario', alvo: '#contato', modoForm: 'visita' },
    { rotulo: 'Pré-cadastro de reserva', icone: 'precadastro', alvo: '#contato', modoForm: 'precadastro', destaque: true },
    { rotulo: 'Instagram', icone: 'instagram', href: igUrl, externo: true }
  ];
}

function limparAtivoTouch() {
  if (!dockEl) return;
  dockEl.querySelectorAll('.dock-lateral__item.ativo-touch').forEach((el) => {
    el.classList.remove('ativo-touch');
  });
}

function agendarFechamento() {
  if (timerFechar) clearTimeout(timerFechar);
  timerFechar = setTimeout(() => {
    dockEl?.classList.remove('dock-lateral--aberto');
    limparAtivoTouch();
  }, 4000);
}

export function iniciarDockLateral() {
  if (iniciado || typeof document === 'undefined') return null;
  iniciado = true;

  dockEl = document.createElement('nav');
  dockEl.id = 'dock-lateral';
  dockEl.className = 'dock-lateral';
  dockEl.setAttribute('aria-label', 'Atalhos rápidos de navegação');

  const itens = obterItensDock();

  for (const item of itens) {
    const a = document.createElement('a');
    a.className = `dock-lateral__item${item.destaque ? ' dock-lateral__item--destaque' : ''}`;
    a.setAttribute('aria-label', item.rotulo);
    a.setAttribute('title', item.rotulo);

    if (item.externo && item.href) {
      a.href = item.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    } else {
      a.href = item.alvo || '#hero';
    }

    const icSpan = document.createElement('span');
    icSpan.className = 'dock-lateral__icone';
    icSpan.innerHTML = icone(item.icone, { tamanho: 15 });

    const txtSpan = document.createElement('span');
    txtSpan.className = 'dock-lateral__rotulo';
    txtSpan.textContent = item.rotulo;

    a.appendChild(icSpan);
    a.appendChild(txtSpan);

    a.addEventListener('click', (ev) => {
      dockEl.classList.remove('dock-lateral--aberto');
      limparAtivoTouch();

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

    dockEl.appendChild(a);
  }

  // Gestos de toque no celular: passar o dedo revela o texto sob o dedo; deslizar p/ direita abre tudo
  let startX = 0;
  let startY = 0;
  let deslizouMenu = false;

  dockEl.addEventListener('touchstart', (ev) => {
    if (!ev.touches.length) return;
    const t = ev.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    deslizouMenu = false;

    const sobDedo = document.elementFromPoint(t.clientX, t.clientY)?.closest('.dock-lateral__item');
    limparAtivoTouch();
    if (sobDedo) {
      sobDedo.classList.add('ativo-touch');
    }
    if (timerFechar) clearTimeout(timerFechar);
  }, { passive: true });

  dockEl.addEventListener('touchmove', (ev) => {
    if (!ev.touches.length) return;
    const t = ev.touches[0];
    const dx = t.clientX - startX;
    const dy = Math.abs(t.clientY - startY);

    if (dx > 18 && dx > dy) {
      deslizouMenu = true;
      dockEl.classList.add('dock-lateral--aberto');
      agendarFechamento();
    }

    const sobDedo = document.elementFromPoint(t.clientX, t.clientY)?.closest('.dock-lateral__item');
    limparAtivoTouch();
    if (sobDedo) {
      sobDedo.classList.add('ativo-touch');
    }
  }, { passive: true });

  dockEl.addEventListener('touchend', () => {
    if (deslizouMenu) {
      agendarFechamento();
      limparAtivoTouch();
    } else {
      setTimeout(limparAtivoTouch, 220);
    }
  }, { passive: true });

  // Fecha se tocar fora do dock quando estiver aberto
  document.addEventListener('touchstart', (ev) => {
    if (!dockEl.contains(ev.target)) {
      dockEl.classList.remove('dock-lateral--aberto');
      limparAtivoTouch();
    }
  }, { passive: true });

  document.body.appendChild(dockEl);
  return dockEl;
}
