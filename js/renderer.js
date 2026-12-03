/**
 * Renderer 2D HTML5 Canvas untuk latar suasana senja dan potret karakter ekspresif.
 */

const MOTES = Array.from({ length: 24 }, (_, idx) => ({
  x: (idx * 73) % 1280,
  y: (idx * 137) % 520,
  r: 1.5 + (idx % 3) * 0.9,
  speedX: 6 + (idx % 5) * 3,
  phase: idx * 0.7,
}));

export class SceneRenderer {
  constructor(canvas, titleCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.titleCanvas = titleCanvas;
    this.titleCtx = titleCanvas ? titleCanvas.getContext('2d') : null;
    this.reduceMotion = false;
    this.state = {
      bg: 'peron_senja',
      character: null,
      expression: 'netral',
      clockFixed: false,
      trainArriving: false,
    };
    this.fadeAlpha = 1;
    this.charBob = 0;
  }

  setReduceMotion(flag) {
    this.reduceMotion = Boolean(flag);
  }

  setSceneState({ bg, character, expression, clockFixed, trainArriving }) {
    const bgChanged = bg && bg !== this.state.bg;
    if (bg) this.state.bg = bg;
    this.state.character = character ?? null;
    this.state.expression = expression || 'netral';
    this.state.clockFixed = Boolean(clockFixed);
    this.state.trainArriving = Boolean(trainArriving);
    if (bgChanged && !this.reduceMotion) {
      this.fadeAlpha = 0.25;
    }
  }

  renderFrame(timeMs) {
    const t = this.reduceMotion ? 0 : timeMs * 0.001;
    if (this.fadeAlpha < 1) {
      this.fadeAlpha = Math.min(1, this.fadeAlpha + 0.06);
    }

    if (this.ctx) {
      const { width, height } = this.canvas;
      this.ctx.save();
      this.drawBackground(this.ctx, width, height, this.state.bg, t);
      if (this.state.character) {
        this.drawCharacter(this.ctx, width, height, this.state.character, this.state.expression, t);
      }
      this.drawAtmosphere(this.ctx, width, height, this.state.bg, t);
      if (this.fadeAlpha < 1) {
        this.ctx.fillStyle = `rgba(21, 18, 31, ${1 - this.fadeAlpha})`;
        this.ctx.fillRect(0, 0, width, height);
      }
      this.ctx.restore();
    }

    if (this.titleCtx && this.titleCanvas) {
      const { width, height } = this.titleCanvas;
      this.titleCtx.save();
      this.titleCtx.scale(width / 1280, height / 720);
      this.drawBackground(this.titleCtx, 1280, 720, 'peron_senja', t);
      this.drawAtmosphere(this.titleCtx, 1280, 720, 'peron_senja', t);
      this.titleCtx.restore();
    }
  }

  drawBackground(ctx, w, h, bgName, t) {
    if (bgName === 'kedai_teh') {
      this.drawTeaShop(ctx, w, h, t);
    } else if (bgName === 'ruang_arsip') {
      this.drawArchiveRoom(ctx, w, h, t);
    } else if (bgName === 'rel_malam') {
      this.drawNightPlatform(ctx, w, h, t);
    } else {
      this.drawDuskPlatform(ctx, w, h, t);
    }
  }

  drawDuskPlatform(ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#231d37');
    sky.addColorStop(0.45, '#59334d');
    sky.addColorStop(0.82, '#be5f43');
    sky.addColorStop(1, '#eaa057');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Matahari senja rendah
    const sunGrad = ctx.createRadialGradient(w * 0.72, h * 0.44, 10, w * 0.72, h * 0.44, 175);
    sunGrad.addColorStop(0, 'rgba(255, 232, 178, 0.95)');
    sunGrad.addColorStop(0.45, 'rgba(242, 149, 77, 0.36)');
    sunGrad.addColorStop(1, 'rgba(242, 149, 77, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.44, 175, 0, Math.PI * 2);
    ctx.fill();

    // Siluet pegunungan jauh
    ctx.fillStyle = '#31233b';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56);
    ctx.lineTo(w * 0.18, h * 0.46);
    ctx.lineTo(w * 0.39, h * 0.54);
    ctx.lineTo(w * 0.62, h * 0.43);
    ctx.lineTo(w * 0.85, h * 0.53);
    ctx.lineTo(w, h * 0.47);
    ctx.lineTo(w, h * 0.72);
    ctx.lineTo(0, h * 0.72);
    ctx.closePath();
    ctx.fill();

    // Rel kereta
    ctx.fillStyle = '#1b1525';
    ctx.fillRect(0, h * 0.62, w, h * 0.12);
    ctx.fillStyle = '#473647';
    ctx.fillRect(0, h * 0.65, w, 5);
    ctx.fillRect(0, h * 0.69, w, 6);

    // Kanopi kayu stasiun
    ctx.fillStyle = '#241b2c';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.82, 0);
    ctx.lineTo(w * 0.68, h * 0.18);
    ctx.lineTo(0, h * 0.18);
    ctx.closePath();
    ctx.fill();

    // Pilar stasiun
    ctx.fillStyle = '#2b2135';
    ctx.fillRect(110, h * 0.17, 28, h * 0.56);
    ctx.fillRect(540, h * 0.17, 26, h * 0.56);

    // Bangunan kantor tiket kiri
    ctx.fillStyle = '#2f253b';
    ctx.fillRect(0, h * 0.24, 240, h * 0.48);
    ctx.fillStyle = '#e5a454';
    ctx.fillRect(42, h * 0.33, 108, 124);
    ctx.fillStyle = '#2f253b';
    ctx.fillRect(92, h * 0.33, 8, 124);
    ctx.fillRect(42, h * 0.39, 108, 8);

    // Jam Stasiun 17:42 (atau berjalan saat clockFixed)
    this.drawStationClock(ctx, 360, 175, this.state.clockFixed, t);

    // Bangku kayu peron
    ctx.fillStyle = '#4f3530';
    ctx.fillRect(790, h * 0.59, 220, 18);
    ctx.fillRect(810, h * 0.55, 180, 26);
    ctx.fillStyle = '#281c21';
    ctx.fillRect(808, h * 0.61, 14, 58);
    ctx.fillRect(980, h * 0.61, 14, 58);

    // Lentera gantung kanan
    const sway = Math.sin(t * 1.4) * 5;
    this.drawLantern(ctx, 553 + sway, h * 0.24, 1);

    // Lantai Peron
    const floorGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    floorGrad.addColorStop(0, '#36293d');
    floorGrad.addColorStop(1, '#1a1423');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Garis aman peron kuning pudar
    ctx.fillStyle = '#c88946';
    ctx.fillRect(0, h * 0.72, w, 10);

    // Papan nama "STASIUN KERTAS"
    ctx.fillStyle = '#f4ebd9';
    ctx.fillRect(625, 225, 250, 56);
    ctx.strokeStyle = '#3b2934';
    ctx.lineWidth = 4;
    ctx.strokeRect(625, 225, 250, 56);
    ctx.fillStyle = '#241b2c';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('STASIUN KERTAS', 750, 260);
  }

  drawTeaShop(ctx, w, h, t) {
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#2a1f2d');
    wall.addColorStop(1, '#1b1420');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Jendela besar melihat senja di luar
    const winSky = ctx.createLinearGradient(0, 90, 0, 410);
    winSky.addColorStop(0, '#442847');
    winSky.addColorStop(1, '#d9844c');
    ctx.fillStyle = winSky;
    ctx.fillRect(90, 90, 460, 310);
    ctx.strokeStyle = '#3d2a29';
    ctx.lineWidth = 14;
    ctx.strokeRect(90, 90, 460, 310);
    ctx.fillStyle = '#3d2a29';
    ctx.fillRect(316, 90, 10, 310);

    // Rak toples teh
    ctx.fillStyle = '#3b2727';
    ctx.fillRect(680, 130, 480, 20);
    ctx.fillRect(680, 260, 480, 20);
    const jarColors = ['#d89748', '#89a16b', '#c6684f', '#e0b975', '#9d6a5e'];
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = jarColors[i];
      ctx.fillRect(710 + i * 90, 74, 48, 56);
      ctx.fillStyle = '#f4ebd9';
      ctx.fillRect(718 + i * 90, 92, 32, 20);
    }

    // Lentera meja hangat
    this.drawLantern(ctx, 220, 430, 0.85);

    // Meja konter kayu
    ctx.fillStyle = '#53352f';
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    ctx.fillStyle = '#6c463c';
    ctx.fillRect(0, h * 0.64, w, 24);

    // Cangkir teh & uap
    ctx.fillStyle = '#f4ebd9';
    ctx.fillRect(860, h * 0.59, 64, 40);
    ctx.strokeStyle = '#f4ebd9';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(930, h * 0.615, 13, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Uap teh
    ctx.strokeStyle = 'rgba(244, 235, 217, 0.35)';
    ctx.lineWidth = 3;
    for (let s = 0; s < 3; s += 1) {
      ctx.beginPath();
      const baseX = 876 + s * 16;
      const wave = Math.sin(t * 2 + s) * 8;
      ctx.moveTo(baseX, h * 0.57);
      ctx.quadraticCurveTo(baseX + wave, h * 0.51, baseX - wave * 0.5, h * 0.45);
      ctx.stroke();
    }
  }

  drawArchiveRoom(ctx, w, h, t) {
    ctx.fillStyle = '#211b2c';
    ctx.fillRect(0, 0, w, h);

    // Lemari arsip kayu
    ctx.fillStyle = '#33252c';
    ctx.fillRect(80, 100, 340, 480);
    ctx.fillRect(860, 100, 340, 480);
    ctx.strokeStyle = '#4e393f';
    ctx.lineWidth = 4;
    for (let y = 140; y < 540; y += 75) {
      ctx.strokeRect(102, y, 140, 56);
      ctx.strokeRect(256, y, 140, 56);
      ctx.strokeRect(882, y, 140, 56);
      ctx.strokeRect(1036, y, 140, 56);
    }

    // Jendela tengah
    const sky = ctx.createLinearGradient(0, 90, 0, 400);
    sky.addColorStop(0, '#1f1b33');
    sky.addColorStop(1, '#8c4b47');
    ctx.fillStyle = sky;
    ctx.fillRect(480, 90, 320, 290);
    ctx.strokeStyle = '#3c2a30';
    ctx.lineWidth = 12;
    ctx.strokeRect(480, 90, 320, 290);

    // Meja kerja & kotak kayu misterius
    ctx.fillStyle = '#4b332d';
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    ctx.fillStyle = '#734d37';
    ctx.fillRect(540, h * 0.55, 200, 96);
    ctx.strokeStyle = '#e89242';
    ctx.lineWidth = 4;
    ctx.strokeRect(540, h * 0.55, 200, 96);
    // Kunci kuningan kecil di kotak
    ctx.fillStyle = '#eab354';
    ctx.fillRect(625, h * 0.59, 30, 24);

    // Lampu meja
    this.drawLantern(ctx, 390, h * 0.49 + Math.sin(t) * 1.5, 0.9);
  }

  drawNightPlatform(ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#0f0e1c');
    sky.addColorStop(0.65, '#1d1c36');
    sky.addColorStop(1, '#3b2d4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Bulan sabit dan bintang
    ctx.fillStyle = '#f8ecd4';
    ctx.beginPath();
    ctx.arc(980, 130, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#131223';
    ctx.beginPath();
    ctx.arc(996, 120, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(248, 236, 212, 0.75)';
    [[140, 90], [260, 150], [420, 72], [680, 110], [830, 65], [1130, 165]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Rel
    ctx.fillStyle = '#151220';
    ctx.fillRect(0, h * 0.61, w, h * 0.13);
    ctx.fillStyle = '#534763';
    ctx.fillRect(0, h * 0.66, w, 5);
    ctx.fillRect(0, h * 0.7, w, 6);

    // Kereta terakhir mendekat di kejauhan jika trainArriving aktif
    if (this.state.trainArriving) {
      const beam = ctx.createRadialGradient(230, h * 0.56, 10, 420, h * 0.59, 440);
      beam.addColorStop(0, 'rgba(255, 224, 150, 0.85)');
      beam.addColorStop(0.5, 'rgba(232, 146, 66, 0.28)');
      beam.addColorStop(1, 'rgba(232, 146, 66, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(210, h * 0.56);
      ctx.lineTo(840, h * 0.42);
      ctx.lineTo(840, h * 0.74);
      ctx.closePath();
      ctx.fill();

      // Badan kereta klasik
      ctx.fillStyle = '#252135';
      ctx.fillRect(0, h * 0.42, 340, h * 0.25);
      ctx.fillStyle = '#e89242';
      ctx.fillRect(298, h * 0.52, 26, 26);
      ctx.fillStyle = '#f4ebd9';
      for (let wx = 30; wx < 250; wx += 68) {
        ctx.fillRect(wx, h * 0.46, 46, 52);
      }
    }

    // Lantai peron malam
    ctx.fillStyle = '#1d1828';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#c88946';
    ctx.fillRect(0, h * 0.72, w, 10);

    this.drawLantern(ctx, 560, h * 0.34, 1.05);
    this.drawStationClock(ctx, 360, 175, true, t);
  }

  drawStationClock(ctx, x, y, ticking, t) {
    ctx.save();
    ctx.fillStyle = '#241b2c';
    ctx.beginPath();
    ctx.arc(x, y, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ebd9';
    ctx.beginPath();
    ctx.arc(x, y, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e89242';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Jarum jam 17:42 (atau berdetak pelan jika sudah diperbaiki)
    const minuteAngle = ticking ? Math.PI * 0.9 + t * 0.15 : Math.PI * 0.9;
    const hourAngle = Math.PI * 0.35;
    ctx.strokeStyle = '#1f1a29';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(hourAngle) * 22, y + Math.sin(hourAngle) * 22);
    ctx.stroke();

    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(minuteAngle) * 34, y + Math.sin(minuteAngle) * 34);
    ctx.stroke();
    ctx.restore();
  }

  drawLantern(ctx, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const glow = ctx.createRadialGradient(0, 24, 4, 0, 24, 120);
    glow.addColorStop(0, 'rgba(255, 209, 117, 0.58)');
    glow.addColorStop(1, 'rgba(232, 146, 66, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 24, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2b2030';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, 0);
    ctx.stroke();

    ctx.fillStyle = '#2b2030';
    ctx.fillRect(-18, 0, 36, 8);
    ctx.fillRect(-16, 44, 32, 8);
    ctx.fillStyle = '#ffd37e';
    ctx.fillRect(-13, 8, 26, 36);
    ctx.restore();
  }

  drawCharacter(ctx, w, h, charId, expression, t) {
    const cx = w * 0.5;
    const bob = Math.sin(t * 2.1) * 3.5;
    const baseY = h * 0.98 + bob;
    const blink = !this.reduceMotion && (Math.floor(t * 1.1) % 5 === 0) && ((t * 1.1) % 1 < 0.14);

    ctx.save();
    ctx.translate(cx, baseY);

    if (charId === 'darma') {
      this.drawDarma(ctx, expression, blink);
    } else if (charId === 'nadia') {
      this.drawNadia(ctx, expression, blink);
    } else if (charId === 'bima') {
      this.drawBima(ctx, expression, blink);
    } else if (charId === 'raka') {
      this.drawRaka(ctx, expression, blink);
    }

    ctx.restore();
  }

  drawDarma(ctx, expression, blink) {
    // Bahu & jas seragam penjaga stasiun tua
    ctx.fillStyle = '#2c364c';
    ctx.beginPath();
    ctx.roundRect(-126, -245, 252, 260, 48);
    ctx.fill();

    // Rompi hangat & kancing kuningan
    ctx.fillStyle = '#4e3c37';
    ctx.beginPath();
    ctx.roundRect(-78, -242, 156, 255, 22);
    ctx.fill();
    ctx.fillStyle = '#f0ebe1';
    ctx.beginPath();
    ctx.moveTo(-36, -245);
    ctx.lineTo(36, -245);
    ctx.lineTo(0, -148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e89242';
    ctx.beginPath();
    ctx.arc(0, -110, 6, 0, Math.PI * 2);
    ctx.arc(0, -68, 6, 0, Math.PI * 2);
    ctx.fill();

    // Leher & Kepala
    ctx.fillStyle = '#d4a182';
    ctx.fillRect(-26, -280, 52, 48);
    ctx.beginPath();
    ctx.arc(0, -342, 68, 0, Math.PI * 2);
    ctx.fill();

    // Rambut putih samping & kumis
    ctx.fillStyle = '#ddd7d1';
    ctx.beginPath();
    ctx.arc(-58, -345, 18, 0, Math.PI * 2);
    ctx.arc(58, -345, 18, 0, Math.PI * 2);
    ctx.fill();

    // Topi penjaga stasiun
    ctx.fillStyle = '#222b3d';
    ctx.beginPath();
    ctx.roundRect(-74, -412, 148, 42, 16);
    ctx.fill();
    ctx.fillStyle = '#e89242';
    ctx.fillRect(-70, -380, 140, 8);
    ctx.fillStyle = '#181e2b';
    ctx.beginPath();
    ctx.ellipse(0, -370, 80, 12, 0, 0, Math.PI);
    ctx.fill();

    this.drawFaceFeatures(ctx, -342, expression, blink, '#ddd7d1', true);
  }

  drawNadia(ctx, expression, blink) {
    // Baju & celemek kedai teh
    ctx.fillStyle = '#994b3b';
    ctx.beginPath();
    ctx.roundRect(-114, -240, 228, 255, 44);
    ctx.fill();

    ctx.fillStyle = '#f2e6d3';
    ctx.beginPath();
    ctx.roundRect(-72, -210, 144, 220, 16);
    ctx.fill();

    // Syal terakota
    ctx.fillStyle = '#d47442';
    ctx.beginPath();
    ctx.roundRect(-64, -252, 128, 42, 18);
    ctx.fill();

    // Rambut belakang & sisi
    ctx.fillStyle = '#261b26';
    ctx.beginPath();
    ctx.arc(0, -340, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-74, -340, 32, 130, 16);
    ctx.roundRect(42, -340, 32, 130, 16);
    ctx.fill();

    // Wajah
    ctx.fillStyle = '#dfb195';
    ctx.fillRect(-22, -278, 44, 42);
    ctx.beginPath();
    ctx.arc(0, -338, 62, 0, Math.PI * 2);
    ctx.fill();

    // Poni lembut
    ctx.fillStyle = '#261b26';
    ctx.beginPath();
    ctx.moveTo(-64, -352);
    ctx.quadraticCurveTo(-18, -388, 64, -350);
    ctx.quadraticCurveTo(10, -365, -64, -352);
    ctx.fill();

    // Jepit rambut warna amber
    ctx.fillStyle = '#e89242';
    ctx.fillRect(34, -366, 20, 7);

    this.drawFaceFeatures(ctx, -336, expression, blink, '#261b26', false);
  }

  drawBima(ctx, expression, blink) {
    // Jaket pelajar & tali tas selempang
    ctx.fillStyle = '#33464b';
    ctx.beginPath();
    ctx.roundRect(-116, -240, 232, 255, 44);
    ctx.fill();

    ctx.fillStyle = '#e6decb';
    ctx.fillRect(-28, -242, 56, 240);

    // Tali tas
    ctx.strokeStyle = '#8b573b';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(-78, -240);
    ctx.lineTo(88, 0);
    ctx.stroke();

    // Kamera analog di dada
    ctx.fillStyle = '#1f1b24';
    ctx.fillRect(-28, -135, 58, 38);
    ctx.fillStyle = '#cfc3b4';
    ctx.beginPath();
    ctx.arc(2, -116, 13, 0, Math.PI * 2);
    ctx.fill();

    // Kepala & rambut acak rapi
    ctx.fillStyle = '#d7a588';
    ctx.fillRect(-22, -278, 44, 42);
    ctx.beginPath();
    ctx.arc(0, -338, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1d1824';
    ctx.beginPath();
    ctx.arc(0, -354, 66, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-64, -352);
    ctx.lineTo(-32, -328);
    ctx.lineTo(-8, -352);
    ctx.lineTo(18, -326);
    ctx.lineTo(44, -348);
    ctx.lineTo(66, -348);
    ctx.lineTo(64, -372);
    ctx.lineTo(-64, -372);
    ctx.closePath();
    ctx.fill();

    this.drawFaceFeatures(ctx, -334, expression, blink, '#1d1824', false);
  }

  drawRaka(ctx, expression, blink) {
    // Mantel kurir arsip
    ctx.fillStyle = '#47364d';
    ctx.beginPath();
    ctx.roundRect(-116, -240, 232, 255, 44);
    ctx.fill();

    ctx.fillStyle = '#e89242';
    ctx.fillRect(-38, -240, 76, 36);

    ctx.fillStyle = '#dca98b';
    ctx.fillRect(-22, -278, 44, 42);
    ctx.beginPath();
    ctx.arc(0, -338, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#221c2a';
    ctx.beginPath();
    ctx.arc(0, -354, 65, Math.PI, Math.PI * 2);
    ctx.fill();

    this.drawFaceFeatures(ctx, -334, expression, blink, '#221c2a', false);
  }

  drawFaceFeatures(ctx, centerY, expression, blink, hairColor, hasMustache) {
    const eyeY = centerY - 6;

    // Alis
    ctx.strokeStyle = hairColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const browTilt = expression === 'sedih' ? -5 : expression === 'penasaran' ? 5 : 0;
    ctx.beginPath();
    ctx.moveTo(-34, eyeY - 18 + browTilt);
    ctx.lineTo(-14, eyeY - 20 - browTilt * 0.5);
    ctx.moveTo(14, eyeY - 20);
    ctx.lineTo(34, eyeY - 18);
    ctx.stroke();

    // Mata
    if (blink) {
      ctx.strokeStyle = '#1f1824';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-32, eyeY);
      ctx.lineTo(-16, eyeY);
      ctx.moveTo(16, eyeY);
      ctx.lineTo(32, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1f1824';
      const r = expression === 'terkejut' ? 7 : 5.5;
      ctx.beginPath();
      ctx.arc(-24, eyeY, r, 0, Math.PI * 2);
      ctx.arc(24, eyeY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6e8';
      ctx.beginPath();
      ctx.arc(-22, eyeY - 2, 2, 0, Math.PI * 2);
      ctx.arc(26, eyeY - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hasMustache) {
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.ellipse(-10, centerY + 18, 13, 6, -0.15, 0, Math.PI * 2);
      ctx.ellipse(10, centerY + 18, 13, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mulut berdasarkan ekspresi
    const mouthY = hasMustache ? centerY + 30 : centerY + 26;
    ctx.strokeStyle = '#6c3932';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (expression === 'tersenyum' || expression === 'hangat') {
      ctx.arc(0, mouthY - 5, 13, 0.2, Math.PI - 0.2);
    } else if (expression === 'sedih') {
      ctx.arc(0, mouthY + 9, 12, Math.PI + 0.3, -0.3);
    } else if (expression === 'terkejut') {
      ctx.arc(0, mouthY + 2, 6, 0, Math.PI * 2);
    } else {
      ctx.moveTo(-10, mouthY);
      ctx.lineTo(10, mouthY);
    }
    ctx.stroke();
  }

  drawAtmosphere(ctx, w, h, bgName, t) {
    if (this.reduceMotion) return;
    ctx.save();
    for (const mote of MOTES) {
      const mx = (mote.x + t * mote.speedX) % w;
      const my = mote.y + Math.sin(t * 1.3 + mote.phase) * 14;
      const alpha = bgName === 'rel_malam' ? 0.52 : 0.32;
      ctx.fillStyle = `rgba(255, 219, 148, ${alpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
