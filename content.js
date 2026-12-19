console.log("[Auto EQ] content.js cargado en", location.href);

let ultima = "";

function leerCancion() {
  const m = navigator.mediaSession.metadata;
  if (!m || !m.title) return null;
  return { title: m.title, artist: m.artist };
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "reenviar") ultima = "";
});

setInterval(() => {
  if (location.pathname.startsWith("/shorts")) return;

  const c = leerCancion();
  if (!c) return;

  const clave = c.artist + " - " + c.title;
  if (clave === ultima) return;
  ultima = clave;

  console.log("Cancion detectada:", c);

  try {
    chrome.runtime.sendMessage({ type: "cancion", title: c.title, artist: c.artist });
  } catch (e) {}
}, 2000);