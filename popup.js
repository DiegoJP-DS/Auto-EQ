const EQ_Default = { bajos: 6, medios: 0, agudos: 3 };
const bandas = ['bajos', 'medios', 'agudos'];
const boton = document.getElementById('toggle');

// Lee los 3 sliders y arma el objeto { bajos, medios, agudos }
function leerSliders() {
  const eq = {};
  bandas.forEach((b) => {
    eq[b] = Number(document.getElementById(b).value);
  });
  return eq;
}

function mostrarValor(banda) {
  const valor = document.getElementById(banda).value;
  document.getElementById('v-' + banda).textContent = valor + ' dB';
}

// Actualiza el texto y color del botón según si el EQ está activo en esta pestaña
async function refrescarBoton() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const { tabActiva } = await chrome.storage.session.get('tabActiva');
  const activo = tabActiva === tab.id;
  boton.textContent = activo ? 'Apagar EQ' : 'Encender EQ';
  boton.classList.toggle('apagar', activo);
}

async function iniciarPopup() { 
  // Cargar valores guardados en los sliders
  const { eq } = await chrome.storage.local.get('eq');
  const actual = eq || EQ_Default;
  bandas.forEach((b) => {
    document.getElementById(b).value = actual[b];
    mostrarValor(b);
  });

  await refrescarBoton();
}

// Al mover un slider: mostrar valor, guardar y mandar al audio en vivo
bandas.forEach((b) => {
  document.getElementById(b).addEventListener('input', () => {
    mostrarValor(b);
    const eq = leerSliders();
    chrome.storage.local.set({ eq });
    chrome.runtime
      .sendMessage({ target: 'offscreen', type: 'set-eq', eq })
      .catch(() => {}); // si el EQ está apagado, no hay nadie escuchando
  });
});


chrome.storage.onChanged.addListener((cambios, area) => {
  if (area !== 'local' || !cambios.eq) return;
  const nuevo = cambios.eq.newValue;
  if (!nuevo) return;
  bandas.forEach((b) => {
    document.getElementById(b).value = nuevo[b];
    mostrarValor(b);
  });
});

// Botón encender/apagar
boton.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.runtime.sendMessage({
    target: 'background',
    type: 'toggle',
    tabId: tab.id
  });
  await refrescarBoton();
});

iniciarPopup();