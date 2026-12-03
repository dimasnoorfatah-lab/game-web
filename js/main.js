import { StoryAudio } from './audio.js';
import { SceneRenderer } from './renderer.js';
import {
  CHARACTERS_CATALOG,
  CLUES_CATALOG,
  ENDINGS_CATALOG,
  STORY_NODES,
} from './story.js';

const STORAGE_SLOTS_KEY = 'senja_stasiun_slots_v1';
const STORAGE_AUTOSAVE_KEY = 'senja_stasiun_autosave_v1';
const STORAGE_ENDINGS_KEY = 'senja_stasiun_endings_v1';
const STORAGE_SETTINGS_KEY = 'senja_stasiun_settings_v1';

const SPEED_MAP = {
  slow: 40,
  normal: 22,
  fast: 10,
  instant: 0,
};

class VisualNovelGame {
  constructor() {
    this.audio = new StoryAudio();
    this.renderer = new SceneRenderer(
      document.getElementById('scene-canvas'),
      document.getElementById('title-canvas')
    );

    this.state = this.createFreshState();
    this.settings = {
      textSpeed: 'normal',
      volume: 55,
      reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };

    this.typingTimer = null;
    this.autoTimer = null;
    this.toastTimer = null;
    this.isTyping = false;
    this.autoMode = false;
    this.storageAvailable = true;

    this.cacheDom();
    this.loadSettings();
    this.bindEvents();
    this.setupDialogFallbacks();
    this.refreshTitleContinueState();
    this.updateToolbarBadges();
    this.applyMotionPreference();
    this.startRenderLoop();
  }

  createFreshState() {
    return {
      nodeId: 'intro_1',
      clues: [],
      metCharacters: [],
      flags: {},
      checkedHotspots: [],
      history: [],
      clockFixed: false,
      trainArriving: false,
      activeEnding: null,
    };
  }

  cacheDom() {
    this.dom = {
      titleScreen: document.getElementById('title-screen'),
      playScreen: document.getElementById('play-screen'),
      endingScreen: document.getElementById('ending-screen'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnContinue: document.getElementById('btn-continue-game'),
      btnOpenEndings: document.getElementById('btn-open-endings'),
      btnJournal: document.getElementById('btn-journal'),
      btnHistory: document.getElementById('btn-history'),
      btnSaveLoad: document.getElementById('btn-save-load'),
      btnMotionToggle: document.getElementById('btn-motion-toggle'),
      btnAudioToggle: document.getElementById('btn-audio-toggle'),
      btnSettings: document.getElementById('btn-settings'),
      clueBadge: document.getElementById('clue-badge'),
      chapterLabel: document.getElementById('chapter-label'),
      locationLabel: document.getElementById('location-label'),
      hotspotLayer: document.getElementById('hotspot-layer'),
      clueToast: document.getElementById('clue-toast'),
      clueToastTitle: document.getElementById('clue-toast-title'),
      choicesContainer: document.getElementById('choices-container'),
      speakerName: document.getElementById('speaker-name'),
      dialogueText: document.getElementById('dialogue-text'),
      progressHint: document.getElementById('progress-hint'),
      advanceIndicator: document.getElementById('advance-indicator'),
      btnAuto: document.getElementById('btn-auto'),
      btnSkipText: document.getElementById('btn-skip-text'),
      btnReturnTitle: document.getElementById('btn-return-title'),
      endingKicker: document.getElementById('ending-kicker'),
      endingTitle: document.getElementById('ending-title'),
      endingSummary: document.getElementById('ending-summary'),
      endingCluesCount: document.getElementById('ending-clues-count'),
      endingCode: document.getElementById('ending-code'),
      btnReplayStory: document.getElementById('btn-replay-story'),
      btnEndingToTitle: document.getElementById('btn-ending-to-title'),
      srAnnouncer: document.getElementById('sr-announcer'),
      // Dialogs
      dialogJournal: document.getElementById('dialog-journal'),
      dialogHistory: document.getElementById('dialog-history'),
      dialogSaveLoad: document.getElementById('dialog-save-load'),
      dialogSettings: document.getElementById('dialog-settings'),
      dialogEndings: document.getElementById('dialog-endings'),
      // Journal tabs & lists
      tabClues: document.getElementById('tab-clues'),
      tabCharacters: document.getElementById('tab-characters'),
      panelClues: document.getElementById('panel-clues'),
      panelCharacters: document.getElementById('panel-characters'),
      cluesEmpty: document.getElementById('clues-empty'),
      cluesList: document.getElementById('clues-list'),
      charactersEmpty: document.getElementById('characters-empty'),
      charactersList: document.getElementById('characters-list'),
      // History & Save
      historyEmpty: document.getElementById('history-empty'),
      historyList: document.getElementById('history-list'),
      storageErrorBanner: document.getElementById('storage-error-banner'),
      saveSlotsList: document.getElementById('save-slots-list'),
      // Settings
      settingTextSpeed: document.getElementById('setting-text-speed'),
      settingVolume: document.getElementById('setting-volume'),
      settingReduceMotion: document.getElementById('setting-reduce-motion'),
      btnResetAllData: document.getElementById('btn-reset-all-data'),
      resetFeedback: document.getElementById('reset-feedback'),
      // Endings archive
      endingsEmpty: document.getElementById('endings-empty'),
      endingsArchiveList: document.getElementById('endings-archive-list'),
    };
  }

  bindEvents() {
    this.dom.btnNewGame.addEventListener('click', () => {
      this.audio.playSelect();
      this.startNewGame();
    });

    this.dom.btnContinue.addEventListener('click', () => {
      this.audio.playSelect();
      const autosave = this.safeReadJson(STORAGE_AUTOSAVE_KEY, null);
      if (autosave && STORY_NODES[autosave.nodeId]) {
        this.loadStateObject(autosave);
      }
    });

    this.dom.btnOpenEndings.addEventListener('click', () => {
      this.audio.playSelect();
      this.renderEndingsArchive();
      this.dom.dialogEndings.showModal();
    });

    this.dom.btnJournal.addEventListener('click', () => {
      this.audio.playSelect();
      this.renderJournal();
      this.dom.dialogJournal.showModal();
    });

    this.dom.btnHistory.addEventListener('click', () => {
      this.audio.playSelect();
      this.renderHistory();
      this.dom.dialogHistory.showModal();
    });

    this.dom.btnSaveLoad.addEventListener('click', () => {
      this.audio.playSelect();
      this.renderSaveSlots();
      this.dom.dialogSaveLoad.showModal();
    });

    this.dom.btnSettings.addEventListener('click', () => {
      this.audio.playSelect();
      this.dom.resetFeedback.textContent = '';
      this.dom.dialogSettings.showModal();
    });

    this.dom.btnMotionToggle.addEventListener('click', () => {
      this.settings.reduceMotion = !this.settings.reduceMotion;
      this.saveSettings();
      this.applyMotionPreference();
      this.announce(
        this.settings.reduceMotion
          ? 'Animasi latar dijeda.'
          : 'Animasi latar diaktifkan.'
      );
    });

    this.dom.btnAudioToggle.addEventListener('click', () => {
      const next = !this.audio.enabled;
      const actual = this.audio.setEnabled(next);
      this.dom.btnAudioToggle.setAttribute('aria-pressed', String(actual));
      this.dom.btnAudioToggle.textContent = actual ? 'Suara: Nyala' : 'Suara: Mati';
      if (actual) this.audio.playSelect();
    });

    // Journal tabs
    this.dom.tabClues.addEventListener('click', () => this.switchJournalTab('clues'));
    this.dom.tabCharacters.addEventListener('click', () => this.switchJournalTab('characters'));

    // Dialogue controls
    this.dom.dialogueText.addEventListener('click', () => this.handleDialogueAdvance());
    this.dom.dialogueText.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handleDialogueAdvance();
      }
    });

    this.dom.btnSkipText.addEventListener('click', () => {
      if (this.isTyping) {
        this.finishTypingImmediately();
      } else {
        this.handleDialogueAdvance();
      }
    });

    this.dom.btnAuto.addEventListener('click', () => {
      this.autoMode = !this.autoMode;
      this.dom.btnAuto.setAttribute('aria-pressed', String(this.autoMode));
      this.dom.btnAuto.textContent = this.autoMode ? 'Otomatis: Aktif' : 'Otomatis';
      if (this.autoMode && !this.isTyping) {
        this.scheduleAutoAdvance();
      } else if (!this.autoMode && this.autoTimer) {
        window.clearTimeout(this.autoTimer);
      }
    });

    this.dom.btnReturnTitle.addEventListener('click', () => {
      this.audio.playSelect();
      this.showScreen('title');
      this.refreshTitleContinueState();
    });

    // Ending buttons
    this.dom.btnReplayStory.addEventListener('click', () => {
      this.audio.playSelect();
      this.startNewGame();
    });
    this.dom.btnEndingToTitle.addEventListener('click', () => {
      this.audio.playSelect();
      this.showScreen('title');
      this.refreshTitleContinueState();
    });

    // Settings inputs
    this.dom.settingTextSpeed.addEventListener('change', (e) => {
      this.settings.textSpeed = e.target.value;
      this.saveSettings();
    });
    this.dom.settingVolume.addEventListener('input', (e) => {
      this.settings.volume = Number(e.target.value);
      this.audio.setVolume(this.settings.volume / 100);
      this.saveSettings();
    });
    this.dom.settingReduceMotion.addEventListener('change', (e) => {
      this.settings.reduceMotion = e.target.checked;
      this.saveSettings();
      this.applyMotionPreference();
    });
    this.dom.btnResetAllData.addEventListener('click', () => {
      this.clearAllSavedData();
    });

    // Global keyboard shortcuts during play
    document.addEventListener('keydown', (e) => {
      if (this.anyDialogOpen()) return;
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

      const key = e.key.toLowerCase();
      if (key === 'j') {
        e.preventDefault();
        this.renderJournal();
        this.dom.dialogJournal.showModal();
        return;
      }
      if (key === 'l') {
        e.preventDefault();
        this.renderHistory();
        this.dom.dialogHistory.showModal();
        return;
      }
      if (key === 's') {
        e.preventDefault();
        this.renderSaveSlots();
        this.dom.dialogSaveLoad.showModal();
        return;
      }

      if (this.dom.playScreen.hidden) return;

      // Number keys 1..4 for choices
      if (['1', '2', '3', '4'].includes(e.key) && !this.dom.choicesContainer.hidden) {
        const idx = Number(e.key) - 1;
        const buttons = this.dom.choicesContainer.querySelectorAll('button');
        if (buttons[idx]) {
          e.preventDefault();
          buttons[idx].click();
        }
        return;
      }

      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) {
        e.preventDefault();
        this.handleDialogueAdvance();
      }
    });
  }

  setupDialogFallbacks() {
    const dialogs = document.querySelectorAll('dialog');
    dialogs.forEach((dialog) => {
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialogs.forEach((dialog) => {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e, dialog);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      });
    }
  }

  anyDialogOpen() {
    return Array.from(document.querySelectorAll('dialog')).some((d) => d.open);
  }

  startRenderLoop() {
    const tick = (now) => {
      this.renderer.renderFrame(now);
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }

  showScreen(name) {
    this.dom.titleScreen.hidden = name !== 'title';
    this.dom.playScreen.hidden = name !== 'play';
    this.dom.endingScreen.hidden = name !== 'ending';
  }

  startNewGame() {
    this.state = this.createFreshState();
    this.autoMode = false;
    this.dom.btnAuto.setAttribute('aria-pressed', 'false');
    this.dom.btnAuto.textContent = 'Otomatis';
    this.showScreen('play');
    this.enterNode('intro_1');
  }

  loadStateObject(saved) {
    this.state = {
      ...this.createFreshState(),
      ...saved,
    };
    this.showScreen('play');
    this.enterNode(this.state.nodeId, { skipHistoryPush: true });
  }

  enterNode(nodeId, options = {}) {
    const node = STORY_NODES[nodeId];
    if (!node) return;

    if (this.typingTimer) window.clearInterval(this.typingTimer);
    if (this.autoTimer) window.clearTimeout(this.autoTimer);

    this.state.nodeId = nodeId;

    if (node.setFlag) {
      this.state.flags[node.setFlag] = true;
    }
    if (node.meetCharacter && !this.state.metCharacters.includes(node.meetCharacter)) {
      this.state.metCharacters.push(node.meetCharacter);
    }
    if (node.clockFixed) this.state.clockFixed = true;
    if (node.trainArriving) this.state.trainArriving = true;
    if (node.bellSfx) this.audio.playStationBell();

    if (node.clue) {
      this.unlockClue(node.clue);
    }

    if (!options.skipHistoryPush) {
      const last = this.state.history[this.state.history.length - 1];
      if (!last || last.nodeId !== nodeId) {
        this.state.history.push({
          nodeId,
          speaker: node.speaker,
          text: node.text,
        });
      }
    }

    this.dom.chapterLabel.textContent = node.chapter;
    this.dom.locationLabel.textContent = node.location;
    this.dom.speakerName.textContent = node.speaker;

    this.renderer.setSceneState({
      bg: node.bg,
      character: node.character,
      expression: node.expression,
      clockFixed: this.state.clockFixed,
      trainArriving: this.state.trainArriving,
    });

    this.renderHotspots(node);
    this.renderChoices(node);
    this.typeText(node.text);
    this.updateToolbarBadges();
    this.autosaveProgress();
  }

  unlockClue(clueId) {
    if (!CLUES_CATALOG[clueId]) return;
    if (this.state.clues.includes(clueId)) return;
    this.state.clues.push(clueId);
    this.audio.playClueChime();
    this.showClueToast(CLUES_CATALOG[clueId].title);
    this.announce(`Petunjuk baru tercatat: ${CLUES_CATALOG[clueId].title}`);
  }

  showClueToast(title) {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.dom.clueToastTitle.textContent = title;
    this.dom.clueToast.hidden = false;
    this.toastTimer = window.setTimeout(() => {
      this.dom.clueToast.hidden = true;
    }, 3600);
  }

  renderHotspots(node) {
    this.dom.hotspotLayer.innerHTML = '';
    if (!node.hotspots || node.hotspots.length === 0) {
      this.dom.hotspotLayer.hidden = true;
      return;
    }

    this.dom.hotspotLayer.hidden = false;
    node.hotspots.forEach((spot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-btn';
      if (this.state.checkedHotspots.includes(spot.id)) {
        btn.classList.add('is-checked');
      }
      btn.style.left = `${spot.x}%`;
      btn.style.top = `${spot.y}%`;
      btn.textContent = this.state.checkedHotspots.includes(spot.id)
        ? `${spot.label} (Sudah)`
        : spot.label;
      btn.addEventListener('click', () => {
        this.audio.playSelect();
        if (!this.state.checkedHotspots.includes(spot.id)) {
          this.state.checkedHotspots.push(spot.id);
        }
        this.enterNode(spot.next);
      });
      this.dom.hotspotLayer.appendChild(btn);
    });
  }

  getVisibleChoices(node) {
    if (!node.choices) return [];
    const anyVisited = Boolean(
      this.state.flags.visitedNadia ||
        this.state.flags.visitedBima ||
        this.state.flags.visitedArchive
    );

    return node.choices.filter((c) => {
      if (c.hideIfFlag && this.state.flags[c.hideIfFlag]) return false;
      if (c.requireAnyVisited && !anyVisited) return false;
      if (c.minClues && this.state.clues.length < c.minClues) return false;
      return true;
    });
  }

  renderChoices(node) {
    this.dom.choicesContainer.innerHTML = '';
    const choices = this.getVisibleChoices(node);

    if (choices.length === 0) {
      this.dom.choicesContainer.hidden = true;
      this.dom.advanceIndicator.hidden = Boolean(node.hotspots);
      this.dom.progressHint.textContent = node.hotspots
        ? 'Pilih salah satu titik pemeriksaan pada gambar di atas'
        : 'Tekan Spasi, Enter, atau klik kotak teks untuk lanjut';
      return;
    }

    this.dom.choicesContainer.hidden = false;
    this.dom.advanceIndicator.hidden = true;
    this.dom.progressHint.textContent = 'Pilih salah satu tindakan (atau tekan tombol angka 1 sampai 3)';

    choices.forEach((choice, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';

      const idxBadge = document.createElement('span');
      idxBadge.className = 'choice-index';
      idxBadge.setAttribute('aria-hidden', 'true');
      idxBadge.textContent = String(index + 1);

      const labelSpan = document.createElement('span');
      labelSpan.textContent = choice.label;

      btn.append(idxBadge, labelSpan);
      btn.addEventListener('click', () => {
        this.audio.playSelect();
        if (choice.clue) {
          this.unlockClue(choice.clue);
        }
        this.enterNode(choice.next);
      });
      this.dom.choicesContainer.appendChild(btn);
    });
  }

  typeText(fullText) {
    const delay = SPEED_MAP[this.settings.textSpeed] ?? 22;
    this.currentFullText = fullText;

    if (delay === 0) {
      this.dom.dialogueText.textContent = fullText;
      this.isTyping = false;
      this.onTypingComplete();
      return;
    }

    this.isTyping = true;
    this.dom.dialogueText.textContent = '';
    let idx = 0;

    this.typingTimer = window.setInterval(() => {
      idx += 1;
      this.dom.dialogueText.textContent = fullText.slice(0, idx);
      if (idx % 4 === 0) {
        this.audio.playBlip();
      }
      if (idx >= fullText.length) {
        this.finishTypingImmediately();
      }
    }, delay);
  }

  finishTypingImmediately() {
    if (this.typingTimer) {
      window.clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
    this.isTyping = false;
    this.dom.dialogueText.textContent = this.currentFullText || '';
    this.onTypingComplete();
  }

  onTypingComplete() {
    if (this.autoMode) {
      this.scheduleAutoAdvance();
    }
  }

  scheduleAutoAdvance() {
    if (this.autoTimer) window.clearTimeout(this.autoTimer);
    const node = STORY_NODES[this.state.nodeId];
    if (!node || node.choices || node.hotspots || node.endId) return;
    this.autoTimer = window.setTimeout(() => {
      if (this.autoMode && !this.isTyping) {
        this.handleDialogueAdvance();
      }
    }, 2400);
  }

  handleDialogueAdvance() {
    if (this.isTyping) {
      this.finishTypingImmediately();
      return;
    }

    const node = STORY_NODES[this.state.nodeId];
    if (!node) return;
    if (node.hotspots && node.hotspots.length > 0) return;
    if (this.getVisibleChoices(node).length > 0) return;

    if (node.endId) {
      this.showEnding(node.endId);
      return;
    }

    if (node.next) {
      this.audio.playSelect();
      this.enterNode(node.next);
    }
  }

  showEnding(endingId) {
    const ending = ENDINGS_CATALOG[endingId];
    if (!ending) return;

    this.state.activeEnding = endingId;
    this.recordUnlockedEnding(endingId);

    this.dom.endingKicker.textContent = ending.code;
    this.dom.endingTitle.textContent = ending.title;
    this.dom.endingSummary.textContent = ending.summary;
    this.dom.endingCluesCount.textContent = `${this.state.clues.length} dari ${Object.keys(CLUES_CATALOG).length}`;
    this.dom.endingCode.textContent = ending.code;

    this.showScreen('ending');
    this.announce(`Akhir cerita tercapai: ${ending.title}`);
  }

  updateToolbarBadges() {
    const total = Object.keys(CLUES_CATALOG).length;
    this.dom.clueBadge.textContent = `${this.state.clues.length}/${total}`;
  }

  /* MODALS RENDERING */
  switchJournalTab(tab) {
    const isClues = tab === 'clues';
    this.dom.tabClues.setAttribute('aria-selected', String(isClues));
    this.dom.tabCharacters.setAttribute('aria-selected', String(!isClues));
    this.dom.panelClues.hidden = !isClues;
    this.dom.panelCharacters.hidden = isClues;
  }

  renderJournal() {
    // Petunjuk
    this.dom.cluesList.innerHTML = '';
    if (this.state.clues.length === 0) {
      this.dom.cluesEmpty.hidden = false;
      this.dom.cluesList.hidden = true;
    } else {
      this.dom.cluesEmpty.hidden = true;
      this.dom.cluesList.hidden = false;
      this.state.clues.forEach((clueId) => {
        const clue = CLUES_CATALOG[clueId];
        if (!clue) return;
        const li = document.createElement('li');
        li.className = 'journal-item';
        const h2 = document.createElement('h2');
        h2.textContent = clue.title;
        const p = document.createElement('p');
        p.textContent = clue.desc;
        li.append(h2, p);
        this.dom.cluesList.appendChild(li);
      });
    }

    // Karakter
    this.dom.charactersList.innerHTML = '';
    const charIds = ['raka', ...this.state.metCharacters];
    const uniqueChars = [...new Set(charIds)];
    if (uniqueChars.length === 0) {
      this.dom.charactersEmpty.hidden = false;
      this.dom.charactersList.hidden = true;
    } else {
      this.dom.charactersEmpty.hidden = true;
      this.dom.charactersList.hidden = false;
      uniqueChars.forEach((cid) => {
        const c = CHARACTERS_CATALOG[cid];
        if (!c) return;
        const li = document.createElement('li');
        li.className = 'journal-item';
        const h2 = document.createElement('h2');
        h2.textContent = `${c.name} (${c.role})`;
        const p = document.createElement('p');
        p.textContent = c.bio;
        li.append(h2, p);
        this.dom.charactersList.appendChild(li);
      });
    }
  }

  renderHistory() {
    this.dom.historyList.innerHTML = '';
    if (this.state.history.length === 0) {
      this.dom.historyEmpty.hidden = false;
      this.dom.historyList.hidden = true;
      return;
    }
    this.dom.historyEmpty.hidden = true;
    this.dom.historyList.hidden = false;

    this.state.history.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      const sp = document.createElement('span');
      sp.className = 'history-speaker';
      sp.textContent = entry.speaker;
      const p = document.createElement('p');
      p.textContent = entry.text;
      li.append(sp, p);
      this.dom.historyList.appendChild(li);
    });
  }

  renderSaveSlots() {
    this.dom.storageErrorBanner.hidden = this.storageAvailable;
    const slots = this.safeReadJson(STORAGE_SLOTS_KEY, [null, null, null]);
    this.dom.saveSlotsList.innerHTML = '';

    for (let i = 0; i < 3; i += 1) {
      const slot = slots[i];
      const li = document.createElement('li');
      li.className = 'slot-card';

      const meta = document.createElement('div');
      meta.className = 'slot-meta';
      const title = document.createElement('h2');
      title.textContent = `Catatan ${i + 1}`;
      const desc = document.createElement('p');
      if (slot && STORY_NODES[slot.nodeId]) {
        const node = STORY_NODES[slot.nodeId];
        desc.textContent = `${node.chapter}: ${node.location} (${slot.savedAt})`;
      } else {
        desc.textContent = 'Slot kosong (belum ada rekaman perjalanan)';
      }
      meta.append(title, desc);

      const actions = document.createElement('div');
      actions.className = 'slot-actions';

      const btnSave = document.createElement('button');
      btnSave.type = 'button';
      btnSave.className = 'mini-btn';
      btnSave.textContent = 'Simpan';
      btnSave.disabled = this.dom.playScreen.hidden;
      btnSave.addEventListener('click', () => {
        this.saveToSlot(i);
        this.renderSaveSlots();
        this.announce(`Progres disimpan ke Catatan ${i + 1}`);
      });

      const btnLoad = document.createElement('button');
      btnLoad.type = 'button';
      btnLoad.className = 'mini-btn';
      btnLoad.textContent = 'Muat';
      btnLoad.disabled = !slot || !STORY_NODES[slot.nodeId];
      btnLoad.addEventListener('click', () => {
        if (!slot) return;
        this.dom.dialogSaveLoad.close();
        this.loadStateObject(slot);
      });

      actions.append(btnSave, btnLoad);
      li.append(meta, actions);
      this.dom.saveSlotsList.appendChild(li);
    }
  }

  renderEndingsArchive() {
    const unlocked = this.safeReadJson(STORAGE_ENDINGS_KEY, []);
    this.dom.endingsArchiveList.innerHTML = '';
    if (!Array.isArray(unlocked) || unlocked.length === 0) {
      this.dom.endingsEmpty.hidden = false;
      this.dom.endingsArchiveList.hidden = true;
      return;
    }

    this.dom.endingsEmpty.hidden = true;
    this.dom.endingsArchiveList.hidden = false;
    unlocked.forEach((eid) => {
      const e = ENDINGS_CATALOG[eid];
      if (!e) return;
      const li = document.createElement('li');
      li.className = 'journal-item';
      const h2 = document.createElement('h2');
      h2.textContent = `${e.code}: ${e.title}`;
      const p = document.createElement('p');
      p.textContent = e.summary;
      li.append(h2, p);
      this.dom.endingsArchiveList.appendChild(li);
    });
  }

  /* STORAGE HELPERS */
  safeReadJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      this.storageAvailable = false;
      return fallback;
    }
  }

  safeWriteJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      this.storageAvailable = true;
      return true;
    } catch {
      this.storageAvailable = false;
      return false;
    }
  }

  saveToSlot(slotIndex) {
    const slots = this.safeReadJson(STORAGE_SLOTS_KEY, [null, null, null]);
    const nowLabel = new Date().toLocaleString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    });
    slots[slotIndex] = {
      ...this.state,
      savedAt: nowLabel,
    };
    this.safeWriteJson(STORAGE_SLOTS_KEY, slots);
  }

  autosaveProgress() {
    this.safeWriteJson(STORAGE_AUTOSAVE_KEY, this.state);
    this.refreshTitleContinueState();
  }

  recordUnlockedEnding(endingId) {
    const unlocked = this.safeReadJson(STORAGE_ENDINGS_KEY, []);
    if (!unlocked.includes(endingId)) {
      unlocked.push(endingId);
      this.safeWriteJson(STORAGE_ENDINGS_KEY, unlocked);
    }
  }

  refreshTitleContinueState() {
    const autosave = this.safeReadJson(STORAGE_AUTOSAVE_KEY, null);
    this.dom.btnContinue.disabled = !(autosave && STORY_NODES[autosave.nodeId]);
  }

  loadSettings() {
    const saved = this.safeReadJson(STORAGE_SETTINGS_KEY, null);
    if (saved) {
      this.settings = { ...this.settings, ...saved };
    }
    this.dom.settingTextSpeed.value = this.settings.textSpeed;
    this.dom.settingVolume.value = String(this.settings.volume);
    this.dom.settingReduceMotion.checked = this.settings.reduceMotion;
    this.audio.setVolume(this.settings.volume / 100);
  }

  saveSettings() {
    this.safeWriteJson(STORAGE_SETTINGS_KEY, this.settings);
  }

  applyMotionPreference() {
    const reduced = Boolean(this.settings.reduceMotion);
    this.renderer.setReduceMotion(reduced);
    document.body.classList.toggle('reduce-motion', reduced);
    this.dom.btnMotionToggle.setAttribute('aria-pressed', String(reduced));
    this.dom.btnMotionToggle.textContent = reduced ? 'Gerak: Dijeda' : 'Jeda Gerak';
    this.dom.settingReduceMotion.checked = reduced;
  }

  clearAllSavedData() {
    try {
      window.localStorage.removeItem(STORAGE_SLOTS_KEY);
      window.localStorage.removeItem(STORAGE_AUTOSAVE_KEY);
      window.localStorage.removeItem(STORAGE_ENDINGS_KEY);
      this.refreshTitleContinueState();
      this.dom.resetFeedback.textContent = 'Semua catatan tersimpan berhasil dihapus.';
    } catch {
      this.dom.resetFeedback.textContent = 'Gagal mengakses penyimpanan browser.';
    }
  }

  announce(message) {
    this.dom.srAnnouncer.textContent = '';
    window.setTimeout(() => {
      this.dom.srAnnouncer.textContent = message;
    }, 30);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new VisualNovelGame();
});
