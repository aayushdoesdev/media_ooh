/** Original 8-second demonstration campaigns. No external brands or claims. */
export const campaignPresets = [
  { id: 'aster', label: 'ASTER / Electric GT', description: 'Automotive · 8 s loop', url: './assets/campaigns/aster.mp4', poster: './assets/campaigns/aster.jpg', duration: 8, kind: 'video' },
  { id: 'tideline', label: 'TIDELINE / Residences', description: 'Real estate · 8 s loop', url: './assets/campaigns/tideline.mp4', poster: './assets/campaigns/tideline.jpg', duration: 8, kind: 'video' },
  { id: 'daybreak', label: 'DAYBREAK / Outdoors', description: 'Lifestyle · 8 s loop', url: './assets/campaigns/daybreak.mp4', poster: './assets/campaigns/daybreak.jpg', duration: 8, kind: 'video' }
];

export function createMediaStudio({ THREE, renderer, onPlaybackChange } = {}) {
  if (!THREE) throw new Error('createMediaStudio needs THREE');
  const active = new Set();
  let playing = true;
  const software = renderer?.constructor?.name === 'SoftwareRenderer';
  async function loadPreset(id) {
    const preset = campaignPresets.find(p => p.id === id);
    if (!preset) throw new Error('Unknown campaign preset: ' + id);
    const video = document.createElement('video');
    video.muted = true; video.loop = true; video.playsInline = true;
    video.preload = 'auto'; video.poster = preset.poster;
    const loaded = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { clean(); reject(new Error('Campaign video timed out')); }, 20000);
      function clean() { clearTimeout(timeout); video.removeEventListener('loadeddata', ready); video.removeEventListener('error', error); }
      function ready() { clean(); resolve(); }
      function error() { clean(); reject(new Error('Campaign video could not be decoded')); }
      video.addEventListener('loadeddata', ready, { once: true });
      video.addEventListener('error', error, { once: true });
    });
    video.src = preset.url; video.load();
    await loaded;
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
    const context = canvas.getContext('2d', { alpha: false });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter; texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(4, renderer?.capabilities?.getMaxAnisotropy?.() || 1);
    let disposed = false, lastMediaTime = -1, lastPaintTime = -1000;
    const media = {
      presetId: preset.id, label: preset.label, url: preset.url, poster: preset.poster,
      video: true, el: video, texture, playbackBlocked: false,
      draw(force = false) {
        if (disposed || video.readyState < 2) return;
        const now = performance.now();
        if (!force && (video.currentTime === lastMediaTime || now - lastPaintTime < (software ? 80 : 32))) return;
        lastMediaTime = video.currentTime; lastPaintTime = now;
        const width = video.videoWidth, height = video.videoHeight;
        const scale = Math.min(canvas.width / width, canvas.height / height);
        context.fillStyle = '#080e10'; context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(video, (canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2, width * scale, height * scale);
        texture.needsUpdate = true;
      },
      async play() {
        if (disposed) return false;
        try { await video.play(); media.playbackBlocked = false; return true; }
        catch { media.playbackBlocked = true; return false; }
      },
      pause() { video.pause(); },
      seek(seconds) { if (!disposed && Number.isFinite(seconds)) { video.currentTime = Math.max(0, Math.min(seconds, video.duration || preset.duration)); } },
      dispose() {
        if (disposed) return;
        disposed = true; video.pause(); video.removeAttribute('src'); video.load(); texture.dispose(); active.delete(media);
      }
    };
    video.addEventListener('seeked', () => media.draw(true));
    active.add(media); media.draw(true);
    if (playing) await media.play();
    return media;
  }
  return {
    presets: campaignPresets,
    loadPreset,
    async setPlaying(value) {
      playing = Boolean(value);
      const results = await Promise.all([...active].map(m => playing ? m.play() : (m.pause(), Promise.resolve(true))));
      onPlaybackChange?.(playing, results.every(Boolean));
      return results.every(Boolean);
    },
    get playing() { return playing; },
    seek(seconds) { active.forEach(m => m.seek(seconds)); },
    update() { active.forEach(m => m.draw()); },
    dispose() { [...active].forEach(m => m.dispose()); }
  };
}
