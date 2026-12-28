let stream = null;
let ctx = null;
let filtros = null; // guarda las 3 bandas para moverlas en vivo
let eqActual = null; // e uarda el ultimo EQ recibido aunque aun no hallan filtros
let preamp = null;
let audifono = null;

const Intensidad = 0.6; // 1 = preset completo, 0 = sin preset

const sumar = (eq) => eq.map((g, i) => g * Intensidad + (audifono?.[i] ?? 0));

function crearFiltro(hz, ganancia) {
  const f = ctx.createBiquadFilter();
  f.type = 'peaking';
  f.frequency.value = hz;
  f.Q.value = 1.41;
  f.gain.value = ganancia;
  return f;
}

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

// Atenúa solo lo necesario según el pico real de los 10 filtros juntos
function gananciaPreamp(total) {
  const freqs = Float32Array.from({ length: 200 }, (_, i) => 20 * 1000 ** (i / 199));
  const db = new Float32Array(200);
  const mag = new Float32Array(200);
  const fase = new Float32Array(200);


  BANDAS.forEach((hz, i) => {
    crearFiltro(hz, total[i]).getFrequencyResponse(freqs, mag, fase);
    mag.forEach((m, j) => (db[j] += 20 * Math.log10(m)));
  });

   // Promedio de la curva entre 100 Hz y 8 kHz
  const zona = db.filter((_, j) => freqs[j] >= 100 && freqs[j] <= 8000);
  const media = zona.reduce((a, b) => a + b, 0) / zona.length;
  console.log('EQ total:', total.map((g) => g.toFixed(1)).join(' '), '| compensación:', (-media).toFixed(1), 'dB');
  return Math.pow(10, -media / 20);
}

function aplicarEQ(eq) {
  eqActual = eq; // siempre se guarda, aunque todavía no haya filtros
  if (!filtros || !ctx) return;

  const total = sumar(eq);
  const t = ctx.currentTime;
  filtros.forEach((f,i) => f.gain.setTargetAtTime(total[i], t, 0.15));
  preamp.gain.setTargetAtTime(gananciaPreamp(total), t, 0.15);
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
  preamp.gain.value = gananciaPreamp(sumar(eqActual)); // para no saturar el volumen

  // Un filtro por banda
  const total = sumar(eqActual);
filtros = BANDAS.map((hz, i) => crearFiltro(hz, total[i]));
console.log('Captura:', stream.getAudioTracks()[0].getSettings());

  // fuente → preamp → 10 filtros → audifonos
  fuente.connect(preamp);
  let ultimo = preamp;
  filtros.forEach((f) => {ultimo.connect(f); ultimo = f; });
  const limitador = ctx.createDynamicsCompressor();
  limitador.threshold.value = -1;
  limitador.knee.value = 0;
  limitador.ratio.value = 20;
  limitador.attack.value = 0.003;
  limitador.release.value = 0.25;
  ultimo.connect(limitador);
  limitador.connect(ctx.destination);

}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.target !== 'offscreen') return;

  if (msg.type === 'start-eq') { audifono = msg.audifono; iniciar(msg.streamId, msg.eq); }
  if (msg.type === 'stop-eq') detener();
  if (msg.type === 'set-eq') aplicarEQ(msg.eq);
  if (msg.type ==  'set-audifono') { audifono = msg.eq;
    if (eqActual) aplicarEQ(eqActual);
  }
});