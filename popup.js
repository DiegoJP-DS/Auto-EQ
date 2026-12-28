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

chkAuto.addEventListener('change', async () => {
  await chrome.storage.local.set({ auto: chkAuto.checked });
  if (!chkAuto.checked) return;

  // Le pide a la pestaña activa que reenvíe la canción actual
  const { tabActiva } = await chrome.storage.session.get('tabActiva');
  if (tabActiva !== undefined) {
    chrome.tabs.sendMessage(tabActiva, { type: 'reenviar' }).catch(() => {});
  }
});



boton.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.runtime.sendMessage({ target: 'background', type: 'toggle', tabId: tab.id });
  await refrescarBoton();
});

async function leer() {
  return chrome.storage.local.get({ misPresets: [], presetActivo: '', ahora: null });
}

function chip(p, activo, propio) {
  const div = document.createElement('div');
  div.className = 'chip' + (p.id === activo ? ' activo' : '');

  const boton = (texto, titulo, accion) => {
    const b = document.createElement('button');
    b.textContent = texto;
    b.title = titulo;
    b.onclick = accion;
    div.appendChild(b);
  };

  boton(p.nombre, p.genero ? 'Automático para ' + p.genero : 'Aplicar', () => elegir(p));
  if (propio) {
    boton('✎', 'Cambiar nombre', () => renombrar(div, p));
    boton('✕', 'Borrar', () => borrar(p.id));
  }
  return div;
}

async function pintar() {
  const { misPresets, presetActivo, ahora } = await leer();
  const fabrica = Object.entries(Presets).map(([id, eq]) => ({ id, nombre: id, eq }));

  document.getElementById('fabrica')
    .replaceChildren(...fabrica.map(p => chip(p, presetActivo, false)));
  document.getElementById('mios')
    .replaceChildren(...misPresets.map(p => chip(p, presetActivo, true)));

  const g = Presets[ahora?.genero] ? ahora.genero : null;
  document.getElementById('paraGenero').disabled = !g;
  document.getElementById('textoGenero').textContent =
    'Usarlo automático para ' + (g ?? 'este género');
}

async function elegir(p) {
  chkAuto.checked = false; // si no, la siguiente canción lo pisa
  await chrome.storage.local.set({ auto: false, presetActivo: p.id });
  ponerSliders(p.eq);
  enviarEQ(p.eq);
}

function renombrar(div, p) {
  const input = document.createElement('input');
  input.value = p.nombre;
  div.replaceChildren(input);
  input.focus();
  input.onkeydown = async (e) => {
    if (e.key !== 'Enter' || !input.value.trim()) return;
    const { misPresets } = await leer();
    misPresets.find(x => x.id === p.id).nombre = input.value.trim();
    await chrome.storage.local.set({ misPresets });
  };
  input.onblur = pintar; // clic fuera = cancelar
}

async function borrar(id) {
  const { misPresets } = await leer();
  await chrome.storage.local.set({ misPresets: misPresets.filter(p => p.id !== id) });
}

document.getElementById('guardar').onclick = async () => {
  const nombre = document.getElementById('nombre').value.trim();
  if (!nombre) return document.getElementById('nombre').focus();

  const { misPresets, ahora } = await leer();
  const nuevo = { id: 'mio-' + Date.now(), nombre, eq: leerSliders() };

  const check = document.getElementById('paraGenero');
  if (check.checked && !check.disabled) {
    misPresets.forEach(p => { if (p.genero === ahora.genero) delete p.genero; });
    nuevo.genero = ahora.genero;
  }
  misPresets.push(nuevo);
  await chrome.storage.local.set({ misPresets, presetActivo: nuevo.id });
  document.getElementById('nombre').value = '';
};

sliders.forEach(s => s.addEventListener('input', () =>
  chrome.storage.local.set({ presetActivo: '' })));

chrome.storage.onChanged.addListener((c) => {
  if (c.misPresets || c.presetActivo || c.ahora) pintar();
});

// Pasa tus presets viejos (custom10) a la lista nueva
async function migrar() {
  const { custom10 } = await chrome.storage.local.get('custom10');
  if (!custom10) return;
  const { misPresets } = await leer();
  for (const [genero, eq] of Object.entries(custom10)) {
    misPresets.push({ id: 'mio-' + genero, nombre: 'Mi ' + genero, eq, genero });
  }
  await chrome.storage.local.set({ misPresets });
  await chrome.storage.local.remove('custom10');
}

migrar().then(iniciarPopup).then(pintar);

async function iniciarAudifonos() {
  const datos = await fetch('audifonos.json').then(r => r.json());
  document.getElementById('listaAudifonos').append(...Object.keys(datos).map(n => new Option(n, n)));

  const input = document.getElementById('audifono');
  const { audifono } = await chrome.storage.local.get('audifono');
  input.value = audifono?.nombre ?? '';

  input.onchange = async () => {
    const nombre = input.value;
    if (nombre && !datos[nombre]) // el modelo no esta en la lista
    return;

    const elegido = nombre ? { nombre, eq: datos[nombre] } : null;
    await chrome.storage.local.set({ audifono: elegido });
    chrome.runtime.sendMessage({ target: 'offscreen', type: 'set-audifono', eq: elegido?.eq ?? null }).catch(() => {});
  };
}

iniciarAudifonos();