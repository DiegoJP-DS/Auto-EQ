importScripts("presets.js");

// Lee los valores guardados del EQ (o los de por defecto)
async function leerEQ() {
  const { eq10 } = await chrome.storage.local.get('eq10');
  return eq10 || EQ_Default;
}

// Ícono "apagado"
async function limpiarIcono(tabId) {
  try {
    await chrome.action.setBadgeText({ text: '', tabId });
    await chrome.action.setTitle({ title: 'Auto EQ', tabId });
  } catch (e) {
    // si la pestaña no existe, el código no explota
  }
}

// Enciende o apaga el EQ en la pestaña indicada
async function alternar(tabId) {
  const { tabActiva } = await chrome.storage.session.get('tabActiva');

  // Click en la pestaña que ya estaba activa → apagar
  if (tabActiva === tabId) {
    chrome.runtime.sendMessage({ target: 'offscreen', type: 'stop-eq' });
    await chrome.storage.session.remove('tabActiva');
    await limpiarIcono(tabId);
    return;
  }

  // Si ya había otra pestaña activa, se le apaga el badge
  if (tabActiva !== undefined) {
    await limpiarIcono(tabActiva);
  }

  // 1. ¿Ya existe la página oculta? Si no, la creamos
  const existentes = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });
  if (existentes.length === 0) {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['USER_MEDIA'],
      justification: 'Procesar el audio de la pestaña con un ecualizador'
    });
  }

  // 2. Pedimos el id del audio de esta pestaña
  const streamId = await chrome.tabCapture.getMediaStreamId({
    targetTabId: tabId
  });

  // 3. Se lo mandamos a la página oculta, junto con los valores del EQ
   const { audifono } = await chrome.storage.local.get('audifono');
  chrome.runtime.sendMessage({
    target: 'offscreen',
    type: 'start-eq',
    streamId: streamId,
    eq: await leerEQ(),
    audifono: audifono?.eq ?? null
  });

  // 4. La pestaña queda activa
  await chrome.storage.session.set({ tabActiva: tabId });
  chrome.action.setBadgeBackgroundColor({ color: '#2e7d32', tabId });
  chrome.action.setBadgeText({ text: 'ON', tabId });
  chrome.action.setTitle({ title: 'EQ activo', tabId });

  // 5. Le pedimos a la pestaña que reenvíe la canción actual para ecualizar de una vez
  chrome.tabs.sendMessage(tabId, { type: 'reenviar' }).catch(() => {});
}

// El popup pide encender/apagar
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target !== 'background') return;

  if (msg.type === 'toggle') {
    alternar(msg.tabId)
      .then(() => sendResponse({ ok: true }))
      .catch((e) => {
        console.error(e);
        sendResponse({ ok: false, error: String(e) });
      });
    return true; // avisa que se responderá más tarde
  }
});

// Si se cierra la pestaña activa, apagamos el audio y la olvidamos
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { tabActiva } = await chrome.storage.session.get('tabActiva');
  if (tabId === tabActiva) {
    chrome.runtime.sendMessage({ target: 'offscreen', type: 'stop-eq' }).catch(() => {});
    await chrome.storage.session.remove('tabActiva');
  }
});

// Auto EQ detección de género 

function cleanTitle(t) {
  return t
    .replace(/\(.*?\)|\[.*?\]/g, '')           // quita (Official Video), [Lyrics]...
    .replace(/\s+(ft\.?|feat\.?)\s+.*/i, '')   // quita "ft. alguien"
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanArtist(a) {
  return a.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
}

// En YouTube normal el "artista" es el canal; si el título trae "Artista - Canción", usamos eso
function parseSong(rawTitle, rawArtist) {
  const t = rawTitle.replace(/#\w+/g, '').trim();
  const partes = t.split(/\s+[-–—]\s+/);

  if (partes.length >= 2) {
    return {
      artist: cleanArtist(partes[0]),
      title: cleanTitle(partes.slice(1).join(' - ')),
    };
  }
  return { artist: cleanArtist(rawArtist || ''), title: cleanTitle(t) };
}

async function buscarAlbumId(query) {
  const r = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=1`)
    .then(r => r.json());
  return r.data?.[0]?.album?.id ?? null;
}

async function getGenreIds(artist, title) {
  try {
    const albumId =
      (await buscarAlbumId(`artist:"${artist}" track:"${title}"`)) ??
      (await buscarAlbumId(`${artist} ${title}`)); // respaldo
    if (!albumId) return [];

    const album = await fetch(`https://api.deezer.com/album/${albumId}`)
      .then(r => r.json());
    return album.genres?.data?.map(g => g.id) ?? [];
  } catch (e) {
    console.error('Error consultando Deezer:', e);
    return [];
  }
}

// Llega una canción nueva desde content.js
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type !== 'cancion') return;

  (async () => {
    const { artist, title } = parseSong(msg.title, msg.artist);
    const ids = await getGenreIds(artist, title);
    const nombre = generoFromIds(ids); // ej: "rock", o null si no hay

    // Siempre guardamos qué suena, para que el popup lo muestre
    await chrome.storage.local.set({
      ahora: { artist, title, genero: nombre ?? 'desconocido' }
    });

    // ¿El usuario quiere cambio automático?
    const { auto = true, misPresets = [] } =
      await chrome.storage.local.get(['auto', 'misPresets']);
    if (!auto || !nombre) return;

    // El preset del usuario manda sobre el de fábrica - se busca el preset para el genero actual
    const mio = misPresets.find(p => p.genero === nombre);
    const preset = mio?.eq ?? Presets[nombre];
    console.log(`"${artist}" - "${title}" → ${nombre}`, preset);

    // Solo ecualizamos si el EQ está encendido en la pestaña de donde viene la canción
    const { tabActiva } = await chrome.storage.session.get('tabActiva');
    if (sender.tab?.id !== tabActiva) {
      console.log('EQ apagado en esa pestaña: no se aplica el preset');
      return;
    }

    await chrome.storage.local.set({ eq10: preset, presetActivo: mio?.id ?? nombre });
    chrome.runtime
      .sendMessage({ target: 'offscreen', type: 'set-eq', eq: preset })
      .catch(() => {});
  })();
});