let stream = null;
let ctx = null;
let filtros = null; // guarda las 3 bandas para moverlas en vivo

function detener() {
  if (stream) {
    stream.getTracks().forEach((pista) => pista.stop());
    stream = null;
  }
  if (ctx) {
    ctx.close();
    ctx = null;
  }
  filtros = null;
}

async function iniciar(streamId, eq) { // ahora recibe también el eq
  detener();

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

  const preamp = ctx.createGain(); // para no saturar el volumen
  preamp.gain.value = 0.7;

  const bajos = ctx.createBiquadFilter();
  bajos.type = 'lowshelf';
  bajos.frequency.value = 200;
  bajos.gain.value = eq.bajos;

  const medios = ctx.createBiquadFilter();
  medios.type = 'peaking';
  medios.frequency.value = 1000;
  medios.Q.value = 1;
  medios.gain.value = eq.medios;

  const agudos = ctx.createBiquadFilter();
  agudos.type = 'highshelf';
  agudos.frequency.value = 4000;
  agudos.gain.value = eq.agudos;

  // Cadena: fuente → preamp → bajos → medios → agudos → parlantes
  fuente.connect(preamp);
  preamp.connect(bajos);
  bajos.connect(medios);
  medios.connect(agudos);
  agudos.connect(ctx.destination);

  filtros = { bajos, medios, agudos };
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.target !== 'offscreen') return;

  if (msg.type === 'start-eq') iniciar(msg.streamId, msg.eq);
  if (msg.type === 'stop-eq') detener();

  if (msg.type === 'set-eq' && filtros) {
    filtros.bajos.gain.value = msg.eq.bajos;
    filtros.medios.gain.value = msg.eq.medios;
    filtros.agudos.gain.value = msg.eq.agudos;
  }
});