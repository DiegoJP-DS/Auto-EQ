const boton = document.getElementById('toggle');
const chkAuto = document.getElementById('auto');

const sliders = BANDAS.map((hz) => {
  const col = document.createElement('label');
  col.className = 'banda';
  col.innerHTML = `<span></span>
    <input type="range" min="-12" max="12" step="1">
    <small>${hz >= 1000 ? hz / 1000 + 'k' : hz}</small>`;
  document.getElementById('bandas').appendChild(col);
  return col.querySelector('input');
});

const leerSliders = () => sliders.map((s) => Number(s.value));
const mostrarValor = (s) => (s.previousElementSibling.textContent = s.value);
const ponerSliders = (eq) => sliders.forEach((s, i) => { s.value = eq[i]; mostrarValor(s); });

function enviarEQ(eq) {
  chrome.storage.local.set({ eq10: eq });
  chrome.runtime.sendMessage({ target: 'offscreen', type: 'set-eq', eq }).catch(() => {});
}

function mostrarAhora(a) {
  document.getElementById('cancion').textContent = a ? `🎵 ${a.artist} - ${a.title}` : '🎵 Nada sonando';
  document.getElementById('genero').textContent = 'Género: ' + (a?.genero ?? '—');
}

async function refrescarBoton() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const { tabActiva } = await chrome.storage.session.get('tabActiva');
  const activo = tabActiva === tab.id;
  boton.textContent = activo ? 'Apagar EQ' : 'Encender EQ';
  boton.classList.toggle('apagar', activo);
}

async function iniciarPopup() {
  const { eq10, ahora, auto = true } = await chrome.storage.local.get(['eq10', 'ahora', 'auto']);
  ponerSliders(eq10 || EQ_Default);
  mostrarAhora(ahora);
  chkAuto.checked = auto;
  await refrescarBoton();
}

sliders.forEach((s) => {
  s.addEventListener('input', () => {
    mostrarValor(s);
    enviarEQ(leerSliders());
  });
});

chrome.storage.onChanged.addListener((cambios, area) => {
  if (area !== 'local') return;
  if (cambios.ahora) mostrarAhora(cambios.ahora.newValue);
  if (cambios.eq10?.newValue) ponerSliders(cambios.eq10.newValue);
});

chkAuto.addEventListener('change', () => {
  chrome.storage.local.set({ auto: chkAuto.checked });
});

document.getElementById('guardar').addEventListener('click', async () => {
  const { ahora, custom10 = {} } = await chrome.storage.local.get(['ahora', 'custom10']);
  if (!ahora || ahora.genero === 'desconocido') return;
  custom10[ahora.genero] = leerSliders();
  await chrome.storage.local.set({ custom10 });
});

document.getElementById('reset').addEventListener('click', async () => {
  const { ahora, custom10 = {} } = await chrome.storage.local.get(['ahora', 'custom10']);
  if (!ahora || !Presets[ahora.genero]) return;
  delete custom10[ahora.genero];
  await chrome.storage.local.set({ custom10 });
  enviarEQ(Presets[ahora.genero]);
});

boton.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.runtime.sendMessage({ target: 'background', type: 'toggle', tabId: tab.id });
  await refrescarBoton();
});

iniciarPopup();