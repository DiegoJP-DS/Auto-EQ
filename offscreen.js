let stream = null;
let ctx = null;
let filtros = null; // guarda las 3 bandas para moverlas en vivo
let eqActual = null; // e uarda el ultimo EQ recibido aunque aun no hallan filtros
let preamp = null;

function detener() {
  if (stream) {
    stream.getTracks().forEach((p) => p.stop());
    stream = null;
  }
  if (ctx) {
    ctx.close();
    ctx = null;
  }
  filtros = null;
}

function gananciaPreamp(eq) {
  return Math.pow(10, -(Math.max(0, ...eq) + 1) / 20);
}

function aplicarEQ(eq) {
  eqActual = eq; // siempre se guarda, aunque todavía no haya filtros
  if (!filtros || !ctx) return;

  const t = ctx.currentTime;
  filtros.forEach((f,i) => f.gain.setTargetAtTime(eq[i], t, 0.15));
  preamp.gain.setTargetAtTime(gananciaPreamp(eq), t, 0.15);
}

async function iniciar(streamId, eq) { // ahora recibe también el eq
  detener();
  eqActual = eq;

  stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: 'tab',
        chromeMediaSourceId: streamId
      }
    }
  });

  ctx = new AudioContext();
  const fuente = ctx.createMediaStreamSource(stream);
  preamp = ctx.createGain();
  preamp.gain.value = gananciaPreamp(eqActual); // para no saturar el volumen

  // Un filtro por banda
  filtros = BANDAS.map((hz, i) => {
    const f = ctx.createBiquadFilter();
    f.type = 'peaking';
    f.frequency.value = hz;
    f.Q.value = 1.41;
    f.gain.value = eqActual[i];
    return f;
  });

  // fuente → preamp → 10 filtros → audifonos
  fuente.connect(preamp);
  let ultimo = preamp;
  filtros.forEach((f) => {ultimo.connect(f); ultimo = f; });
  ultimo.connect(ctx.destination);

}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.target !== 'offscreen') return;

  if (msg.type === 'start-eq') iniciar(msg.streamId, msg.eq);
  if (msg.type === 'stop-eq') detener();
  if (msg.type === 'set-eq') aplicarEQ(msg.eq);
});