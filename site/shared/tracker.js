// Camera and body tracking, shared by every game. Gives the game one Moves object and calls onFrame after every picture.
// Settings are kept in the browser under 'island-', so the camera and sound choices carry over between games.
(function () {
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  const cam = document.getElementById('cam'), eye = document.getElementById('eye'), ctx = eye.getContext('2d'), moves = new Moves();
  const keep = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('island-' + k)); localStorage.setItem('island-' + k, JSON.stringify(v)); } catch { return null; } };
  moves.hands = false; moves.near = 1.4; moves.wide = 1.7; // small children wander, so only stop them when they get properly close
  let pose, stream, live = 0, cams = [], at = 0, mode = keep('engine') ?? 0, test = null, costs = [], wake;
  // Processor mode skips the graphics chip. It is the quicker one on some phones, so a slow start tries it once.
  const engine = () => ({ modelComplexity: 0, useCpuInference: mode === 2 });
  const T = window.Tracker = { moves, ready: false, onFrame: () => {}, get many() { return cams.length > 1; }, get on() { return !!stream; } };

  function make() {
    if (pose) return;
    pose = new Pose({ locateFile: f => '../shared/pose/' + f });
    pose.setOptions({ ...engine(), smoothLandmarks: true, minDetectionConfidence: .5, minTrackingConfidence: .5 });
    pose.onResults(r => {
      if (!stream) return;
      const t = performance.now(), lm = r.poseLandmarks, W = eye.width, H = eye.height;
      ctx.drawImage(r.image, 0, 0, W, H);
      if (lm) {
        ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#ffc531'; ctx.beginPath();
        for (const [a, b] of BONES) if (lm[a].visibility > .4 && lm[b].visibility > .4) { ctx.moveTo(lm[a].x * W, lm[a].y * H); ctx.lineTo(lm[b].x * W, lm[b].y * H); }
        ctx.stroke(); ctx.beginPath(); ctx.arc(lm[0].x * W, lm[0].y * H, Math.max(8, Math.abs(lm[11].x - lm[12].x) * W * .36), 0, 7); ctx.stroke();
      }
      moves.update(lm, r.poseWorldLandmarks, cam.videoWidth / cam.videoHeight || 4 / 3, t); T.body = lm; T.aspect = cam.videoWidth / cam.videoHeight || 4 / 3; T.onFrame(t);
    });
  }
  function judge(ms) {
    costs.push(ms); if (costs.length < 30) return;
    const mean = costs.slice(5).reduce((a, b) => a + b) / (costs.length - 5); costs = [];
    if (test) { if (mean > test.ms) { mode = test.mode; pose.setOptions(engine()); } test = null; keep('engine', mode); keep('tried', true); }
    else if (mean > 24 && !keep('tried')) { test = { ms: mean, mode }; mode = mode === 2 ? 0 : 2; pose.setOptions(engine()); }
  }
  async function loop(mine) {
    let seen = -1, shown = 0, used = 0, idle = 0, wakeUp = null;
    const tick = () => { shown++; wakeUp?.(); if (mine === live) cam.requestVideoFrameCallback(tick); };
    if (cam.requestVideoFrameCallback) cam.requestVideoFrameCallback(tick);
    while (mine === live) {
      if (cam.requestVideoFrameCallback && idle < 4) { if (shown === used) await new Promise(r => { wakeUp = r; setTimeout(r, 250); }); idle = shown === used ? idle + 1 : 0; used = shown; }
      else await new Promise(requestAnimationFrame);
      if (mine !== live) return;
      if (cam.readyState < 2 || !cam.videoWidth || cam.currentTime === seen) continue;
      seen = cam.currentTime;
      try {
        make(); const t = performance.now(); await pose.send({ image: cam });
        if (T.ready) judge(performance.now() - t); T.ready = true;
      } catch (e) { console.error(e); T.broken = true; return; }
    }
  }
  T.open = async id => {
    live++; stream?.getTracks().forEach(t => t.stop()); stream = null;
    const size = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } };
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
    const want = id || keep('cam');
    const ask = d => navigator.mediaDevices.getUserMedia({ audio: false, video: d ? { ...size, deviceId: { exact: d } } : { ...size, facingMode: 'environment' } });
    stream = await ask(want).catch(e => { if (want && !id && /Overconstrained|NotFound/.test(e.name)) return ask(); throw e; });
    cam.srcObject = stream; await cam.play();
    cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    at = Math.max(0, cams.findIndex(d => d.deviceId === stream.getVideoTracks()[0].getSettings().deviceId));
    try { wake = await navigator.wakeLock?.request('screen'); } catch {}
    moves.restart(); loop(++live);
  };
  T.next = async () => { const d = cams[(at + 1) % cams.length]; if (!d) return; try { await T.open(d.deviceId); keep('cam', d.deviceId); } catch { await T.open(cams[at]?.deviceId); } };
  T.close = () => { live++; stream?.getTracks().forEach(t => t.stop()); stream = null; cam.srcObject = null; try { wake?.release(); } catch {} };
  T.keep = keep;
})();
