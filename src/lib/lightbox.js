/* ============================================================================
 * lightbox.js — VISUALIZADOR EM TELA CHEIA PARA TODAS AS MÍDIAS DO SITE
 * ----------------------------------------------------------------------------
 * Permite clicar/tocar em qualquer imagem de conteúdo ou item da galeria ticker
 * (inclusive com gradiente ou legenda sobreposta) para abri-lo inteiro na tela.
 * ==========================================================================*/

let modalEl = null;
let imgEl = null;
let videoEl = null;
let legendaEl = null;
let iniciado = false;

const SELETORES_CAIXA_IMAGEM = [
  '.sjc-slide-imagem-box',
  '.quadro-projeto-pdf__foto-caixa',
  '.card-profundidade',
  '.localizacao-mapa-caixa',
  '.mapa-oficial-caixa',
  '.patrimonio-foto-destaque',
  '.quadro-autossuf__esquerda',
  '.lifestyle-foto-caixa'
].join(', ');

function criarModal() {
  if (modalEl) return modalEl;

  modalEl = document.createElement('div');
  modalEl.id = 'pd-lightbox';
  modalEl.className = 'lightbox-modal';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-label', 'Visualização da mídia');
  modalEl.hidden = true;

  const conteudo = document.createElement('div');
  conteudo.className = 'lightbox-modal__conteudo';

  const btnFechar = document.createElement('button');
  btnFechar.type = 'button';
  btnFechar.className = 'lightbox-modal__fechar';
  btnFechar.setAttribute('aria-label', 'Fechar visualização');
  btnFechar.textContent = '✕';

  imgEl = document.createElement('img');
  imgEl.className = 'lightbox-modal__img';
  imgEl.alt = '';
  imgEl.hidden = true;

  videoEl = document.createElement('video');
  videoEl.className = 'lightbox-modal__video';
  videoEl.controls = true;
  videoEl.playsInline = true;
  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.hidden = true;

  legendaEl = document.createElement('p');
  legendaEl.className = 'lightbox-modal__legenda';

  conteudo.appendChild(btnFechar);
  conteudo.appendChild(imgEl);
  conteudo.appendChild(videoEl);
  conteudo.appendChild(legendaEl);
  modalEl.appendChild(conteudo);
  document.body.appendChild(modalEl);

  btnFechar.addEventListener('click', fecharLightbox);
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl || e.target === conteudo) {
      fecharLightbox();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalEl && !modalEl.hidden) {
      fecharLightbox();
    }
  });

  return modalEl;
}

export function abrirLightbox(src, alt = '') {
  if (!src) return;
  criarModal();
  videoEl.pause();
  videoEl.removeAttribute('src');
  videoEl.hidden = true;

  imgEl.src = src;
  imgEl.alt = alt || 'Imagem ampliada';
  imgEl.hidden = false;

  legendaEl.textContent = alt || '';
  legendaEl.hidden = !alt;
  modalEl.hidden = false;
  document.documentElement.classList.add('lightbox-aberto');
}

export function abrirLightboxVideo(src, poster = '', legenda = '') {
  if (!src) return;
  criarModal();
  imgEl.removeAttribute('src');
  imgEl.hidden = true;

  videoEl.src = src;
  if (poster) videoEl.poster = poster;
  else videoEl.removeAttribute('poster');
  videoEl.hidden = false;

  legendaEl.textContent = legenda || '';
  legendaEl.hidden = !legenda;
  modalEl.hidden = false;
  document.documentElement.classList.add('lightbox-aberto');
  videoEl.play().catch(() => {});
}

export function fecharLightbox() {
  if (!modalEl || modalEl.hidden) return;
  modalEl.hidden = true;
  imgEl.removeAttribute('src');
  imgEl.hidden = true;
  videoEl.pause();
  videoEl.removeAttribute('src');
  videoEl.hidden = true;
  document.documentElement.classList.remove('lightbox-aberto');
}

function ehImagemIgnorada(img) {
  if (!img) return true;
  if (img.closest('.barra-topo, .lightbox-modal, .whatsapp-flutuante')) return true;
  if (
    img.classList.contains('hero__bg-img') ||
    img.classList.contains('painel-fundo-img') ||
    img.classList.contains('icone')
  ) {
    return true;
  }
  const rect = img.getBoundingClientRect();
  if (rect.width > 0 && rect.width < 48 && rect.height > 0 && rect.height < 48) {
    return true;
  }
  return false;
}

export function iniciarLightbox() {
  if (iniciado || typeof document === 'undefined') return;
  iniciado = true;

  document.addEventListener('click', (e) => {
    if (e.target.closest('.lightbox-modal, a, button')) return;

    // 1. Itens da galeria em movimento (ticker de #possibilidades)
    const tickerItem = e.target.closest('.ticker-video-item');
    if (tickerItem) {
      const vid = tickerItem.querySelector('video');
      const vSrc = vid?.currentSrc || vid?.getAttribute('src');
      const poster = vid?.getAttribute('poster') || '';
      const legenda = tickerItem.querySelector('.ticker-video-legenda')?.textContent?.trim() || '';
      if (vSrc) {
        e.preventDefault();
        abrirLightboxVideo(vSrc, poster, legenda);
        return;
      }
      if (poster) {
        e.preventDefault();
        abrirLightbox(poster, legenda);
        return;
      }
    }

    // Demais vídeos de player normal não interceptam o clique de play/pause
    if (e.target.closest('video')) return;

    // 2. Qualquer imagem de conteúdo
    let imgAlvo = e.target.closest('img');
    if (ehImagemIgnorada(imgAlvo)) {
      imgAlvo = null;
    }

    if (!imgAlvo) {
      const caixa = e.target.closest(SELETORES_CAIXA_IMAGEM);
      if (caixa) {
        const candidata = caixa.querySelector('img:not(.painel-fundo-img):not(.hero__bg-img)');
        if (candidata && !ehImagemIgnorada(candidata)) {
          imgAlvo = candidata;
        }
      }
    }

    if (!imgAlvo) return;

    const src = imgAlvo.currentSrc || imgAlvo.getAttribute('src');
    if (!src) return;

    e.preventDefault();
    abrirLightbox(src, imgAlvo.getAttribute('alt') || '');
  });
}
