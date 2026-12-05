/* ============================================================================
 * googleEarthModal.js — INTEGRAÇÃO COM A MARCAÇÃO KML DO TOPÓGRAFO
 * ----------------------------------------------------------------------------
 * Exibe o levantamento oficial (20250121_Geo_Aderbal.kml), gera prévia vetorial
 * fiel dos 276 pontos medidos em campo e oferece abertura direta do arquivo
 * .kml no Google Earth (app/Pro) ou do ponto exato no Google Earth Web.
 * ==========================================================================*/

import config from '../config.js';

let modalEl = null;
let svgContainer = null;
let infoEl = null;
let iniciado = false;
let pontosCache = null;

async function carregarPontosKml(kmlUrl) {
  if (pontosCache) return pontosCache;
  const resp = await fetch(kmlUrl);
  if (!resp.ok) throw new Error('Falha ao carregar KML');
  const xmlText = await resp.text();
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const placemarks = Array.from(doc.querySelectorAll('Placemark'));
  const pontos = [];

  for (const pm of placemarks) {
    const nome = pm.querySelector('name')?.textContent?.trim() || '';
    const coordStr = pm.querySelector('coordinates')?.textContent?.trim() || '';
    const parts = coordStr.split(',').map(Number);
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      pontos.push({
        nome,
        lon: parts[0],
        lat: parts[1],
        alt: Number.isFinite(parts[2]) ? parts[2] : 662,
        ehBase: /base/i.test(nome)
      });
    }
  }
  pontosCache = pontos;
  return pontos;
}

function renderizarSvgKml(pontos) {
  if (!svgContainer || !pontos || !pontos.length) return;

  const lons = pontos.map((p) => p.lon);
  const lats = pontos.map((p) => p.lat);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);

  const spanLon = Math.max(0.0001, maxLon - minLon);
  const spanLat = Math.max(0.0001, maxLat - minLat);

  const W = 440;
  const H = 300;
  const PAD = 26;
  const scale = Math.min((W - PAD * 2) / spanLon, (H - PAD * 2) / spanLat);
  const offsetX = (W - spanLon * scale) / 2;
  const offsetY = (H - spanLat * scale) / 2;

  const proj = (p) => ({
    x: +(offsetX + (p.lon - minLon) * scale).toFixed(1),
    y: +(H - (offsetY + (p.lat - minLat) * scale)).toFixed(1)
  });

  const normais = pontos.filter((p) => !p.ehBase);
  const bases = pontos.filter((p) => p.ehBase);

  const ptsNormais = normais.map((p) => {
    const { x, y } = proj(p);
    return `<circle cx="${x}" cy="${y}" r="2.2" fill="#39FF14" fill-opacity="0.82"/>`;
  }).join('');

  const ptsBases = bases.map((p) => {
    const { x, y } = proj(p);
    return `
      <circle cx="${x}" cy="${y}" r="5.5" fill="#ECC880" stroke="#04191F" stroke-width="1.5"/>
      <text x="${x + 8}" y="${y + 3}" fill="#ECC880" font-size="10" font-family="sans-serif" font-weight="600">${p.nome.replace('Base:', '')}</text>
    `;
  }).join('');

  svgContainer.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="earth-kml-svg" role="img" aria-label="Planta dos ${pontos.length} pontos georreferenciados pelo topógrafo">
      <defs>
        <radialGradient id="earthGlow" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="rgba(57, 255, 20, 0.14)"/>
          <stop offset="100%" stop-color="rgba(4, 25, 31, 0)"/>
        </radialGradient>
      </defs>
      <rect width="${W}" height="${H}" rx="12" fill="url(#earthGlow)"/>
      ${ptsNormais}
      ${ptsBases}
    </svg>
  `;

  if (infoEl) {
    infoEl.textContent = `${pontos.length} pontos GPS do topógrafo (20250121_Geo_Aderbal.kml) • Centro: -23.117500, -45.998780 • Altitude média: 662 m`;
  }
}

function criarModalEarth() {
  if (modalEl) return modalEl;

  const kmlUrl = config.propriedades?.kmlUrl || '/geo/20250121_Geo_Aderbal.kml';
  const earthWebUrl = config.propriedades?.earthLink || 'https://earth.google.com/web/@-23.117500,-45.998780,662a,1050d,35y,0h,45t,0r';

  modalEl = document.createElement('div');
  modalEl.id = 'pd-modal-earth';
  modalEl.className = 'earth-modal';
  modalEl.setAttribute('role', 'dialog');
  modalEl.setAttribute('aria-modal', 'true');
  modalEl.setAttribute('aria-label', 'Geolocalização Oficial no Google Earth');
  modalEl.hidden = true;

  const caixa = document.createElement('div');
  caixa.className = 'earth-modal__caixa';

  const btnFechar = document.createElement('button');
  btnFechar.type = 'button';
  btnFechar.className = 'earth-modal__fechar';
  btnFechar.setAttribute('aria-label', 'Fechar');
  btnFechar.textContent = '✕';

  const badge = document.createElement('span');
  badge.className = 'earth-modal__tag';
  badge.textContent = 'LEVANTAMENTO TOPOGRÁFICO OFICIAL';

  const titulo = document.createElement('h3');
  titulo.className = 'earth-modal__titulo';
  titulo.textContent = 'Geolocalização no Google Earth';

  svgContainer = document.createElement('div');
  svgContainer.className = 'earth-modal__mapa-preview';
  svgContainer.textContent = 'Carregando pontos do topógrafo...';

  infoEl = document.createElement('p');
  infoEl.className = 'earth-modal__meta';
  infoEl.textContent = 'Arquivo: 20250121_Geo_Aderbal.kml • Centro: -23.117500, -45.998780';

  const acoes = document.createElement('div');
  acoes.className = 'earth-modal__acoes';

  const btnKml = document.createElement('a');
  btnKml.className = 'btn-pdf btn-pdf--dourado btn-pdf--bloco';
  btnKml.href = kmlUrl;
  btnKml.setAttribute('download', '20250121_Geo_Aderbal.kml');
  btnKml.innerHTML = '<span>Abrir / Baixar Marcação KML do Topógrafo (.kml)</span> <span class="btn-pdf__seta" aria-hidden="true">↗</span>';

  const btnWeb = document.createElement('a');
  btnWeb.className = 'btn-pdf btn-pdf--vidro btn-pdf--bloco';
  btnWeb.href = earthWebUrl;
  btnWeb.target = '_blank';
  btnWeb.rel = 'noopener noreferrer';
  btnWeb.innerHTML = '<span>Abrir Coordenada Exata no Google Earth Web</span> <span class="btn-pdf__seta" aria-hidden="true">↗</span>';

  acoes.appendChild(btnKml);
  acoes.appendChild(btnWeb);

  const dica = document.createElement('p');
  dica.className = 'earth-modal__dica';
  dica.textContent = 'No celular com app Google Earth ou Google Earth Pro, o arquivo .kml abre direto sobre os 276 pontos. No navegador, baixe o .kml e importe em Projetos → Importar arquivo KML.';

  caixa.appendChild(btnFechar);
  caixa.appendChild(badge);
  caixa.appendChild(titulo);
  caixa.appendChild(svgContainer);
  caixa.appendChild(infoEl);
  caixa.appendChild(acoes);
  caixa.appendChild(dica);
  modalEl.appendChild(caixa);
  document.body.appendChild(modalEl);

  btnFechar.addEventListener('click', fecharModalEarth);
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) fecharModalEarth();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalEl && !modalEl.hidden) {
      fecharModalEarth();
    }
  });

  return modalEl;
}

export function abrirModalEarth() {
  criarModalEarth();
  modalEl.hidden = false;
  document.documentElement.classList.add('lightbox-aberto');

  const kmlUrl = config.propriedades?.kmlUrl || '/geo/20250121_Geo_Aderbal.kml';
  carregarPontosKml(kmlUrl)
    .then(renderizarSvgKml)
    .catch(() => {
      if (svgContainer) {
        svgContainer.textContent = 'Pronto para abrir o arquivo KML oficial do topógrafo.';
      }
    });
}

export function fecharModalEarth() {
  if (!modalEl || modalEl.hidden) return;
  modalEl.hidden = true;
  document.documentElement.classList.remove('lightbox-aberto');
}

export function iniciarGoogleEarthModal() {
  if (iniciado || typeof document === 'undefined') return;
  iniciado = true;

  document.addEventListener('click', (ev) => {
    const gatilho = ev.target.closest('[data-earth-kml]');
    if (!gatilho) return;
    ev.preventDefault();
    abrirModalEarth();
  });
}
