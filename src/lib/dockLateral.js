/* ============================================================================
 * dockLateral.js — BOTÃO FLUTUANTE "GUIA DO PARAÍSO" NA LATERAL ESQUERDA
 * ----------------------------------------------------------------------------
 * Fica fechado como apenas 1 botão horizontal compacto com título.
 * Abre o menu completo com os 11 atalhos somente quando o usuário clica/toca.
 * Apenas o item selecionado (ou seção ativa na tela) acende em azul.
 * ==========================================================================*/

import config from '../config.js';
import { icone } from './icones.js';
import { irPara } from './scroll.js';
import { ativarModoContato } from './secoes.js';
import { montarLinkWhatsApp } from './whatsapp.js';

let dockEl = null;
let gatilhoEl = null;
let painelEl = null;
let iniciado = false;
let aberto = false;

function obterItensDock() {
  const earthUrl = config.propriedades?.earthLink || config.localizacao?.earthLink;
  const igUrl = config.redes?.instagram || 'https://www.instagram.com/paraisodasaguas_sjc/';
  const waUrl = montarLinkWhatsApp('faleConosco');

  return [
    { id: 'imagens', rotulo: 'Imagens locais', icone: 'imagem', alvo: '#efeito-paraiso .carrossel-profundidade', spy: '#efeito-paraiso' },
    { id: 'video', rotulo: 'Vídeo local', icone: 'video', alvo: '#efeito-paraiso', spy: '#efeito-paraiso' },
    { id: 'localizacao', rotulo: 'Localização', icone: 'pin', alvo: '#localizacao', spy: '#localizacao' },
    { id: 'earth', rotulo: 'Google Earth', icone: 'globo', href: earthUrl, externo: true },
    { id: 'projetos', rotulo: 'Projetos', icone: 'casa', alvo: '#possibilidades', spy: '#possibilidades' },
    { id: 'sjc', rotulo: 'São José dos Campos', icone: 'cidade', alvo: '#sao-jose', spy: '#sao-jose' },
    { id: 'infra', rotulo: 'Infraestrutura', icone: 'fibra', alvo: '#infraestrutura', spy: '#infraestrutura' },
    { id: 'whatsapp', rotulo: 'Fale conosco', icone: 'chat', href: waUrl, externo: true },
    { id: 'visita', rotulo: 'Agendar visita', icone: 'calendario', alvo: '#contato', modoForm: 'visita', spy: '#contato' },
    { id: 'precadastro', rotulo: 'Pré-cadastro de reserva', icone: 'precadastro', alvo: '#contato', modoForm: 'precadastro', spy: '#contato' },
    { id: 'instagram', rotulo: 'Instagram', icone: 'instagram', href: igUrl, externo: true }
  ];
}

function definirSelecionado(itemId) {
  if (!painelEl) return;
  painelEl.querySelectorAll('.dock-lateral__item').forEach((el) => {
    el.classList.toggle('selecionado', el.dataset.dockId === itemId);
  });
}

function abrirMenu() {
  if (!dockEl || !painelEl || aberto) return;
  aberto = true;
  dockEl.classList.add('dock-lateral--aberto');
  painelEl.hidden = false;
  gatilhoEl?.setAttribute('aria-expanded', 'true');
}

function fecharMenu() {
  if (!dockEl || !painelEl || !aberto) return;
  aberto = false;
  dockEl.classList.remove('dock-lateral--aberto');
  painelEl.hidden = true;
  gatilhoEl?.setAttribute('aria-expanded', 'false');
}

export function iniciarDockLateral() {
  if (iniciado || typeof document === 'undefined') return null;
  iniciado = true;

  dockEl = document.createElement('aside');
  dockEl.id = 'dock-lateral';
  dockEl.className = 'dock-lateral';
  dockEl.setAttribute('aria-label', 'Guia do Paraíso');

  // Botão horizontal compacto fechado
  gatilhoEl = document.createElement('button');
  gatilhoEl.type = 'button';
  gatilhoEl.id = 'dock-lateral-gatilho';
  gatilhoEl.className = 'dock-lateral__gatilho';
  gatilhoEl.setAttribute('aria-expanded', 'false');
  gatilhoEl.setAttribute('aria-controls', 'dock-lateral-painel');

  const icGatilho = document.createElement('span');
  icGatilho.className = 'dock-lateral__gatilho-icone';
  icGatilho.innerHTML = icone('globo', { tamanho: 15 });

  const txtGatilho = document.createElement('span');
  txtGatilho.textContent = 'Guia do Paraíso';

  gatilhoEl.appendChild(icGatilho);
  gatilhoEl.appendChild(txtGatilho);
  dockEl.appendChild(gatilhoEl);

  // Painel completo (oculto até clicar/tocar no botão)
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

  gatilhoEl.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (aberto) fecharMenu();
    else abrirMenu();
  });

  btnFechar.addEventListener('click', (ev) => {
    ev.stopPropagation();
    fecharMenu();
  });

  // Fecha ao clicar/tocar fora ou apertar ESC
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

  // Destaca em azul somente a seção atualmente visível caso nenhuma ação externa tenha sido escolhida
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
            // Não sobrescreve pré-cadastro se estiver ativo no formulário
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

  document.body.appendChild(dockEl);
  return dockEl;
}
