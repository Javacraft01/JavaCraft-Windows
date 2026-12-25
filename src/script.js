// ==========================================
// MINECRAFT 1.20.4 - JAVASCRIPT COMPLETO E FINAL (COM EDIT PROFILE, SKINS, HITBOXES, FOME E MECÂNICAS)
// ==========================================

function getCurrentFormattedDate() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

const splashes = ["Place ALL the blocks!", "100% pure JavaScript!", "Java Edition 1.20.4", "Crystal Clear Water!", "Made in CodePen!", "Jᔑ⍊ᔑᓵ∷ᔑ⎓ℸ ̣"];
const splashEl = document.getElementById('splash');
if (splashEl) splashEl.textContent = splashes[Math.floor(Math.random() * splashes.length)];

const clickSound = document.getElementById('click-sound');
window.addEventListener('click', () => {
  if (clickSound) {
    clickSound.play().then(() => { clickSound.pause(); clickSound.currentTime = 0; }).catch(() => {});
  }
}, { once: true });

document.addEventListener('click', (event) => {
  const target = event.target.closest('.mc-button, .tab-btn');
  if (target && !target.classList.contains('disabled') && clickSound) {
    clickSound.currentTime = 0;
    clickSound.play().catch(e => console.log("Erro ao tocar som:", e));
  }
});

// ==========================================
// CONFIGURAÇÕES DE PERFIL (EDIT PROFILE + PRÉVIA 3D + CAPA)
// ==========================================
const DEFAULT_STEVE_SKIN_URL = 'https://assets.mcasset.cloud/1.20.4/assets/minecraft/textures/entity/player/wide/steve.png';
const HEROBRINE_SKIN_URL = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/entity/player/wide/steve.png';
let playerName = localStorage.getItem('mc_player_name') || 'Steve';
let playerSkinType = localStorage.getItem('mc_player_skin') || 'steve';
let playerCapeData = localStorage.getItem('mc_player_cape') || 'none';

const profileScreen = document.getElementById('profile-screen');
const playerNameInput = document.getElementById('player-name-input');
const skinSelect = document.getElementById('skin-select');
const customSkinFile = document.getElementById('custom-skin-file');
const btnUploadSkin = document.getElementById('btn-upload-skin');
const btnProfileDone = document.getElementById('btn-profile-done');
const skinPreviewContainer = document.getElementById('skin-preview-model');

// Injeta dinamicamente o seletor e botão de Capa na tela Edit Profile
let capeSelect = document.getElementById('cape-select');
let customCapeFile = document.getElementById('custom-cape-file');
let btnUploadCape = document.getElementById('btn-upload-cape');

(function ensureCapeControlsUI() {
  const profileInputs = document.querySelector('#profile-screen .profile-inputs');
  if (!profileInputs || document.getElementById('cape-select')) return;

  const capeLabel = document.createElement('label');
  capeLabel.style.marginTop = '15px';
  capeLabel.style.display = 'block';
  capeLabel.textContent = 'Selecionar Capa:';

  const capeRow = document.createElement('div');
  capeRow.className = 'skin-select-row';

  capeSelect = document.createElement('select');
  capeSelect.id = 'cape-select';
  capeSelect.className = 'mc-select';
  capeSelect.innerHTML = `
    <option value="none">Sem Capa</option>
    <option value="custom">Carregar capa...</option>
  `;

  customCapeFile = document.createElement('input');
  customCapeFile.type = 'file';
  customCapeFile.id = 'custom-cape-file';
  customCapeFile.accept = 'image/*';
  customCapeFile.style.display = 'none';

  btnUploadCape = document.createElement('button');
  btnUploadCape.id = 'btn-upload-cape';
  btnUploadCape.className = 'mc-button';
  btnUploadCape.textContent = '+';
  btnUploadCape.title = 'Carregar textura de capa (.png)';

  capeRow.appendChild(capeSelect);
  capeRow.appendChild(customCapeFile);
  capeRow.appendChild(btnUploadCape);

  profileInputs.appendChild(capeLabel);
  profileInputs.appendChild(capeRow);
})();

let previewScene = null;
let previewCamera = null;
let previewRenderer = null;
let previewPlayerModel = null;
let previewAnimId = null;

function getActiveSkinUrl() {
  if (playerSkinType && playerSkinType.startsWith('data:image')) {
    return playerSkinType;
  }
  if (playerSkinType === 'herobrine') {
    return HEROBRINE_SKIN_URL;
  }
  return DEFAULT_STEVE_SKIN_URL;
}

function syncSkinSelectUI() {
  if (skinSelect) {
    if (playerSkinType && playerSkinType.startsWith('data:image')) {
      let customOpt = Array.from(skinSelect.options).find(opt => opt.value === 'custom');
      if (!customOpt) {
        customOpt = document.createElement('option');
        customOpt.value = 'custom';
        customOpt.textContent = 'Skin Personalizada';
        skinSelect.appendChild(customOpt);
      }
      skinSelect.value = 'custom';
    } else {
      skinSelect.value = playerSkinType || 'steve';
    }
  }

  if (capeSelect) {
    if (playerCapeData && playerCapeData.startsWith('data:image')) {
      let customCapeOpt = Array.from(capeSelect.options).find(opt => opt.value === 'custom');
      if (customCapeOpt) {
        customCapeOpt.textContent = 'Capa Personalizada';
      }
      capeSelect.value = 'custom';
    } else {
      capeSelect.value = 'none';
    }
  }
}

function applyCapeToModel(model) {
  if (!model || !model.userData || !model.userData.capePivot) return;
  const { capePivot, capeMesh } = model.userData;

  if (playerCapeData && playerCapeData.startsWith('data:image')) {
    const capeTex = loadTexture(playerCapeData);
    capeTex.magFilter = THREE.NearestFilter;
    capeTex.minFilter = THREE.NearestFilter;
    capeMesh.material.map = capeTex;
    capeMesh.material.needsUpdate = true;
    capePivot.visible = true;
  } else {
    capePivot.visible = false;
  }
}

function updatePreviewSkinTexture() {
  if (!previewPlayerModel) return;
  const newSkinTex = loadTexture(getActiveSkinUrl());
  newSkinTex.magFilter = THREE.NearestFilter;
  newSkinTex.minFilter = THREE.NearestFilter;

  previewPlayerModel.traverse((child) => {
    if (child.isMesh && child.material && child !== previewPlayerModel.userData.capeMesh) {
      child.material.map = newSkinTex;
      child.material.needsUpdate = true;
    }
  });
  applyCapeToModel(previewPlayerModel);
}

function initSkinPreview3D() {
  if (!skinPreviewContainer || typeof THREE === 'undefined') return;

  if (!previewRenderer) {
    const width = Math.max(skinPreviewContainer.clientWidth || 160, 120);
    const height = Math.max(skinPreviewContainer.clientHeight || 220, 150);

    previewScene = new THREE.Scene();
    previewCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    previewCamera.position.set(0, 1.15, 2.85);
    previewCamera.lookAt(0, 0.95, 0);

    previewRenderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    previewRenderer.setSize(width, height);
    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    skinPreviewContainer.innerHTML = '';
    skinPreviewContainer.appendChild(previewRenderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    previewScene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
    dirLight.position.set(2, 4, 3);
    previewScene.add(dirLight);

    previewPlayerModel = createSteveModel();
    previewPlayerModel.rotation.y = 0;
    previewScene.add(previewPlayerModel);
  } else {
    const width = Math.max(skinPreviewContainer.clientWidth || 160, 120);
    const height = Math.max(skinPreviewContainer.clientHeight || 220, 150);
    previewCamera.aspect = width / height;
    previewCamera.updateProjectionMatrix();
    previewRenderer.setSize(width, height);
  }

  updatePreviewSkinTexture();

  if (!previewAnimId) {
    const animatePreview = () => {
      previewAnimId = requestAnimationFrame(animatePreview);
      if (!profileScreen || !profileScreen.classList.contains('active')) return;
      if (previewPlayerModel) {
        previewPlayerModel.rotation.y += 0.015;
      }
      if (previewRenderer && previewScene && previewCamera) {
        previewRenderer.render(previewScene, previewCamera);
      }
    };
    animatePreview();
  }
}

function applyPlayerSkinToModels() {
  const newSkinTex = loadTexture(getActiveSkinUrl());
  newSkinTex.magFilter = THREE.NearestFilter;
  newSkinTex.minFilter = THREE.NearestFilter;

  if (steveModel) {
    steveModel.traverse((child) => {
      if (child.isMesh && child.material && child !== steveModel.userData.capeMesh) {
        child.material.map = newSkinTex;
        child.material.needsUpdate = true;
      }
    });
    applyCapeToModel(steveModel);
  }

  if (handArmMesh) {
    handArmMesh.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.map = newSkinTex;
        child.material.needsUpdate = true;
      }
    });
  }

  updatePreviewSkinTexture();
}

if (playerNameInput) playerNameInput.value = playerName;
syncSkinSelectUI();

btnUploadSkin?.addEventListener('click', () => {
  customSkinFile.click();
});

skinSelect?.addEventListener('change', () => {
  if (skinSelect.value === 'custom') {
    customSkinFile?.click();
    return;
  }
  playerSkinType = skinSelect.value;
  localStorage.setItem('mc_player_skin', playerSkinType);
  applyPlayerSkinToModels();
});

customSkinFile?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(event) {
      playerSkinType = event.target.result;
      localStorage.setItem('mc_player_skin', playerSkinType);
      syncSkinSelectUI();
      applyPlayerSkinToModels();
      addChatMessage("Skin personalizada carregada com sucesso!");
    };
    reader.readAsDataURL(file);
  }
});

btnUploadCape?.addEventListener('click', () => {
  customCapeFile?.click();
});

capeSelect?.addEventListener('change', () => {
  if (capeSelect.value === 'custom') {
    customCapeFile?.click();
    return;
  }
  playerCapeData = 'none';
  localStorage.setItem('mc_player_cape', playerCapeData);
  applyPlayerSkinToModels();
});

customCapeFile?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(event) {
      playerCapeData = event.target.result;
      localStorage.setItem('mc_player_cape', playerCapeData);
      syncSkinSelectUI();
      applyPlayerSkinToModels();
      addChatMessage("Capa personalizada carregada com sucesso!");
    };
    reader.readAsDataURL(file);
  }
});

btnProfileDone?.addEventListener('click', () => {
  const nameVal = playerNameInput.value.trim();
  playerName = nameVal !== '' ? nameVal : 'Steve';
  localStorage.setItem('mc_player_name', playerName);

  if (skinSelect && skinSelect.value !== 'custom' && !(playerSkinType && playerSkinType.startsWith('data:image'))) {
    playerSkinType = skinSelect.value;
    localStorage.setItem('mc_player_skin', playerSkinType);
  }
  applyPlayerSkinToModels();

  if (profileScreen) profileScreen.classList.remove('active');
  const mainMenu = document.getElementById('main-menu');
  if (mainMenu) mainMenu.classList.add('active');
});

window.addEventListener('DOMContentLoaded', () => {
  const mainMenu = document.getElementById('main-menu');
  if (mainMenu) mainMenu.classList.remove('active');
  if (profileScreen) profileScreen.classList.add('active');
  setTimeout(() => initSkinPreview3D(), 30);
});

window.addEventListener('resize', () => {
  if (profileScreen && profileScreen.classList.contains('active')) {
    initSkinPreview3D();
  }
});

let worlds = JSON.parse(localStorage.getItem('mc_worlds')) || [
  { id: 'world_default', name: 'Novo mundo', date: '13/01/2026 15:11', seed: '1337', mode: 'Sobrevivência', version: '1.20.4', cheats: false }
];
let selectedWorldId = worlds.length > 0 ? worlds[0].id : null;
let currentWorldSeed = 1337;
let activeWorldCheats = false;

function saveWorldsToStorage() { localStorage.setItem('mc_worlds', JSON.stringify(worlds)); }

function updateButtonStates() {
  const editBtn = document.getElementById('btn-edit-world');
  const deleteBtn = document.getElementById('btn-delete-world');
  const playBtn = document.getElementById('btn-play-selected');
  const recreateBtn = document.getElementById('btn-recreate-world');

  if (selectedWorldId && worlds.length > 0) {
    if (editBtn) editBtn.classList.remove('disabled');
    if (deleteBtn) deleteBtn.classList.remove('disabled');
    if (playBtn) playBtn.classList.remove('disabled');
    if (recreateBtn) recreateBtn.classList.remove('disabled');
  } else {
    if (editBtn) editBtn.classList.add('disabled');
    if (deleteBtn) deleteBtn.classList.add('disabled');
    if (playBtn) playBtn.classList.add('disabled');
    if (recreateBtn) recreateBtn.classList.add('disabled');
  }
}

function renderWorldList() {
  const container = document.querySelector('.world-list-container');
  if (!container) return;
  container.innerHTML = '';

  if (worlds.length === 0) {
    container.innerHTML = '<div style="color: #aaa; text-align: center; padding: 20px; font-size: 16px;">Nenhum mundo encontrado. Crie um novo!</div>';
    selectedWorldId = null;
    updateButtonStates();
    return;
  }

  worlds.forEach(world => {
    const item = document.createElement('div');
    item.className = `world-item ${world.id === selectedWorldId ? 'selected' : ''}`;
    item.innerHTML = `
      <div class="world-icon"></div>
      <div class="world-info">
        <h3>${world.name}</h3>
        <p>${world.name} (${world.date})</p>
        <p>Modo ${world.mode}, versão: ${world.version}</p>
      </div>
    `;
    item.addEventListener('click', () => {
      document.querySelectorAll('.world-item').forEach(el => el.classList.remove('selected'));
      item.classList.add('selected');
      selectedWorldId = world.id;
      updateButtonStates();
    });
    container.appendChild(item);
  });
  updateButtonStates();
}
renderWorldList();

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function loadSelectedWorldSeed() {
  const world = worlds.find(w => w.id === selectedWorldId);
  if (world) {
    currentWorldSeed = world.seed ? (isNaN(world.seed) ? hashCode(world.seed) : parseInt(world.seed)) : 1337;
    activeWorldCheats = Boolean(world.cheats);
  } else {
    currentWorldSeed = 1337;
    activeWorldCheats = false;
  }
}

const mainMenu = document.getElementById('main-menu');
const selectWorldMenu = document.getElementById('select-world-menu');
const createWorldMenu = document.getElementById('create-world-menu');
const pauseMenu = document.getElementById('pause-menu');

document.getElementById('btn-singleplayer')?.addEventListener('click', () => {
  mainMenu.classList.remove('active');
  selectWorldMenu.classList.add('active');
  renderWorldList();
});

document.getElementById('btn-create-new')?.addEventListener('click', () => {
  selectWorldMenu.classList.remove('active');
  createWorldMenu.classList.add('active');
});

document.getElementById('btn-cancel-create')?.addEventListener('click', () => {
  createWorldMenu.classList.remove('active');
  selectWorldMenu.classList.add('active');
});

document.getElementById('btn-back-select')?.addEventListener('click', () => {
  selectWorldMenu.classList.remove('active');
  mainMenu.classList.add('active');
});

document.getElementById('btn-edit-world')?.addEventListener('click', () => {
  if (!selectedWorldId) return;
  const currentWorld = worlds.find(w => w.id === selectedWorldId);
  if (!currentWorld) return;
  const newName = prompt("Editar nome do mundo:", currentWorld.name);
  if (newName !== null && newName.trim() !== "") {
    currentWorld.name = newName.trim();
    saveWorldsToStorage();
    renderWorldList();
  }
});

document.getElementById('btn-delete-world')?.addEventListener('click', () => {
  if (!selectedWorldId) return;
  worlds = worlds.filter(w => w.id !== selectedWorldId);
  saveWorldsToStorage();
  selectedWorldId = worlds.length > 0 ? worlds[0].id : null;
  renderWorldList();
});

document.getElementById('btn-recreate-world')?.addEventListener('click', () => {
  if (!selectedWorldId) return;
  const currentWorld = worlds.find(w => w.id === selectedWorldId);
  if (!currentWorld) return;

  const newWorld = {
    id: 'world_' + Date.now(),
    name: currentWorld.name + " (Cópia)",
    date: getCurrentFormattedDate(),
    seed: currentWorld.seed || Math.floor(Math.random() * 100000).toString(),
    mode: currentWorld.mode,
    version: '1.20.4',
    cheats: currentWorld.cheats || false
  };

  worlds.push(newWorld);
  saveWorldsToStorage();
  selectedWorldId = newWorld.id;

  selectWorldMenu.classList.remove('active');
  loadSelectedWorldSeed();
  init3DGame();
});

const tabGameBtn = document.getElementById('tab-game-btn');
const tabWorldBtn = document.getElementById('tab-world-btn');
const tabMoreBtn = document.getElementById('tab-more-btn');
const tabGame = document.getElementById('tab-game');
const tabWorld = document.getElementById('tab-world');
const tabMore = document.getElementById('tab-more');

function switchCreateTab(activeBtn, activeContent) {
  [tabGameBtn, tabWorldBtn, tabMoreBtn].forEach(btn => btn?.classList.remove('active'));
  [tabGame, tabWorld, tabMore].forEach(content => content?.classList.remove('active'));
  activeBtn?.classList.add('active');
  activeContent?.classList.add('active');
}

tabGameBtn?.addEventListener('click', () => switchCreateTab(tabGameBtn, tabGame));
tabWorldBtn?.addEventListener('click', () => switchCreateTab(tabWorldBtn, tabWorld));
tabMoreBtn?.addEventListener('click', () => switchCreateTab(tabMoreBtn, tabMore));

const gamemodes = ["Sobrevivência", "Criativo", "Espectador", "Hardcore"];
let currentGamemode = 0;
document.getElementById('btn-gamemode')?.addEventListener('click', () => {
  currentGamemode = (currentGamemode + 1) % gamemodes.length;
  document.getElementById('txt-gamemode').textContent = gamemodes[currentGamemode];
});

const difficulties = ["Pacífico", "Fácil", "Normal", "Difícil"];
let currentDiff = 2;
document.getElementById('btn-difficulty')?.addEventListener('click', () => {
  currentDiff = (currentDiff + 1) % difficulties.length;
  document.getElementById('txt-difficulty').textContent = difficulties[currentDiff];
});

let cheats = false;
document.getElementById('btn-cheats')?.addEventListener('click', () => {
  cheats = !cheats;
  document.getElementById('txt-cheats').textContent = cheats ? "ON" : "OFF";
});

document.getElementById('btn-confirm-create')?.addEventListener('click', () => {
  const worldNameInput = document.getElementById('world-name');
  const worldSeedInput = document.getElementById('world-seed');
  const name = worldNameInput && worldNameInput.value.trim() !== '' ? worldNameInput.value.trim() : 'Novo mundo';
  const seedValue = worldSeedInput && worldSeedInput.value.trim() !== '' ? worldSeedInput.value.trim() : Math.floor(Math.random() * 100000).toString();

  const newWorld = {
    id: 'world_' + Date.now(),
    name: name,
    date: getCurrentFormattedDate(),
    seed: seedValue,
    mode: gamemodes[currentGamemode],
    version: '1.20.4',
    cheats: cheats
  };
  worlds.push(newWorld);
  saveWorldsToStorage();
  selectedWorldId = newWorld.id;
  createWorldMenu.classList.remove('active');
  loadSelectedWorldSeed();
  init3DGame();
});

document.getElementById('btn-play-selected')?.addEventListener('click', () => {
  if (!selectedWorldId && worlds.length === 0) { alert("Crie um mundo primeiro!"); return; }
  const currentWorld = worlds.find(w => w.id === selectedWorldId);
  if (currentWorld) { currentWorld.date = getCurrentFormattedDate(); saveWorldsToStorage(); }
  selectWorldMenu.classList.remove('active');
  loadSelectedWorldSeed();
  init3DGame();
});

document.getElementById('btn-resume')?.addEventListener('click', () => {
  pauseMenu.classList.remove('active');
  isGamePaused = false;
  if (renderer && renderer.domElement) renderer.domElement.requestPointerLock();
});

let animationFrameId = null;
document.getElementById('btn-save-quit')?.addEventListener('click', () => {
  pauseMenu.classList.remove('active');
  isGamePaused = false;
  isPlayerDead = false;
  closeGameChat(false);
  if (chatMessages) chatMessages.innerHTML = '';
  const currentWorld = worlds.find(w => w.id === selectedWorldId);
  if (currentWorld) { currentWorld.date = getCurrentFormattedDate(); saveWorldsToStorage(); }
  if (animationFrameId) { cancelAnimationFrame(animationFrameId); animationFrameId = null; }
  if (scene) {
    loadedChunks.forEach(chunkGroup => scene.remove(chunkGroup));
    pigs.forEach(p => scene.remove(p));
    pigs = [];
    boats.forEach(b => scene.remove(b));
    boats = [];
    mountedBoat = null;
    if (steveModel) scene.remove(steveModel);
    if (chunkBordersGroup) scene.remove(chunkBordersGroup);
    if (hitboxesGroup) scene.remove(hitboxesGroup);
    if (breakOverlayMesh) scene.remove(breakOverlayMesh);
    if (camera) scene.remove(camera);
  }
  clearAllTorchVisuals(); blockFacingMap.clear(); waterLevelMap.clear(); loadedChunks.clear(); worldBlocks.clear(); blockTypesMap.clear();
  document.getElementById('hotbar-wrapper').style.display = 'none';
  document.getElementById('crosshair').style.display = 'none';
  document.getElementById('game-hud').style.display = 'none';
  document.getElementById('inventory-screen').classList.remove('active');
  document.getElementById('crafting-table-screen').classList.remove('active');
  if (document.getElementById('furnace-screen')) document.getElementById('furnace-screen').classList.remove('active');
  document.getElementById('death-screen').classList.remove('active');
  isInventoryOpen = false; isCraftingTableOpen = false; isFurnaceOpen = false; activeFurnaceKey = null;
  mainMenu.classList.add('active');
  document.querySelector('.menu-container').style.display = 'flex';
});

document.getElementById('btn-respawn')?.addEventListener('click', () => {
  document.getElementById('death-screen').classList.remove('active');
  isPlayerDead = false; isGamePaused = false;
  playerHealth = 20;
  playerFood = 20;
  playerSaturation = 5.0;
  playerExhaustion = 0.0;
  starvationTimer = 0.0;
  playerVelocityY = 0;
  regenTimer = 0;
  updateHUD();
  const safeSpawn = findSafeLandSpawn();
  const spawnHeight = getTerrainHeight(safeSpawn.x, safeSpawn.z) + PLAYER_HEIGHT + 1;
  playerPosition.set(safeSpawn.x, Math.max(spawnHeight, 16), safeSpawn.z);
  if (renderer && renderer.domElement) renderer.domElement.requestPointerLock();
});

document.getElementById('btn-death-title')?.addEventListener('click', () => {
  document.getElementById('death-screen').classList.remove('active');
  isPlayerDead = false;
  document.getElementById('btn-save-quit')?.click();
});

const debugDiv = document.createElement('div');
debugDiv.style.position = 'absolute'; debugDiv.style.top = '10px'; debugDiv.style.left = '10px';
debugDiv.style.color = '#ffffff'; debugDiv.style.fontFamily = 'monospace'; debugDiv.style.fontSize = '13px';
debugDiv.style.textShadow = '1px 1px 0px #000'; debugDiv.style.display = 'none'; debugDiv.style.zIndex = '1000';
document.body.appendChild(debugDiv);

let showDebug = false, showChunkBorders = false, showHitboxes = false;
const chunkBordersGroup = new THREE.Group();
const hitboxesGroup = new THREE.Group();
let scene, camera, renderer;
const CHUNK_SIZE = 16, BLOCK_SIZE = 1, RENDER_DISTANCE = 1.5;
const moveState = { forward: false, backward: false, left: false, right: false, jump: false };
let euler = new THREE.Euler(0, 0, 0, 'YXZ');
let playerVelocityY = 0, isGrounded = false, isGamePaused = false, walkTime = 0;
const playerPosition = new THREE.Vector3(8, 25, 8);
let cameraMode = 0;
const GRAVITY = -28.0, JUMP_FORCE = 9.0, PLAYER_HEIGHT = 1.34;
const loadedChunks = new Map(), worldBlocks = new Map(), blockTypesMap = new Map();
let steveModel, selectedBlockType = null, cloudsMesh = null, cloudsTexture = null;
let playerHealth = 20, playerFood = 20, isPlayerDead = false;
let playerSaturation = 5.0;
let playerExhaustion = 0.0;
let starvationTimer = 0.0;
let cactusDamageTimer = 0;
let regenTimer = 0;
const REGEN_INTERVAL = 4.0;

const DAY_CYCLE_DURATION = 1200.0;
const DAY_HALF_DURATION = 600.0;
const TICKS_PER_DAY = 24000;
let worldTimeSeconds = 0;
let totalTicksElapsed = 0;
let ambientLightRef = null;
let sunLightRef = null;
let lastLightBucket = -1;

function setWorldTimeByTicks(targetTicks) {
  const normalizedDayTicks = ((targetTicks % TICKS_PER_DAY) + TICKS_PER_DAY) % TICKS_PER_DAY;
  worldTimeSeconds = (normalizedDayTicks / TICKS_PER_DAY) * DAY_CYCLE_DURATION;
  lastLightBucket = -1;
  updateCaveLighting(1, true);
}

function getDayPhaseInfo() {
  const t = ((worldTimeSeconds % DAY_CYCLE_DURATION) + DAY_CYCLE_DURATION) % DAY_CYCLE_DURATION;

  if (t < DAY_HALF_DURATION) {
    if (t < 480.0) {
      return {
        phaseName: 'Dia',
        skyMultiplier: 1.0,
        ambientIntensity: 0.72,
        sunIntensity: 0.85,
        tintColor: new THREE.Color(0x87CEEB),
        cloudColor: 0xffffff
      };
    } else {
      const sunsetProgress = (t - 480.0) / 120.0;
      const daySky = new THREE.Color(0x87CEEB);
      const afternoonSky = new THREE.Color(0xe88b5a);
      const nightSky = new THREE.Color(0x0b132b);
      const tintColor = sunsetProgress < 0.75
        ? daySky.clone().lerp(afternoonSky, sunsetProgress / 0.75)
        : afternoonSky.clone().lerp(nightSky, (sunsetProgress - 0.75) / 0.25);

      return {
        phaseName: 'Tarde',
        skyMultiplier: THREE.MathUtils.lerp(1.0, 0.22, sunsetProgress),
        ambientIntensity: THREE.MathUtils.lerp(0.72, 0.24, sunsetProgress),
        sunIntensity: THREE.MathUtils.lerp(0.85, 0.20, sunsetProgress),
        tintColor,
        cloudColor: sunsetProgress < 0.75 ? 0xffb88c : 0x6b6f8e
      };
    }
  } else {
    const nightElapsed = t - DAY_HALF_DURATION;
    let nightFactor = 1.0;
    if (nightElapsed > 540.0) {
      nightFactor = 1.0 - ((nightElapsed - 540.0) / 60.0);
    }

    const nightSky = new THREE.Color(0x0b132b);
    const dawnSky = new THREE.Color(0x87CEEB);
    return {
      phaseName: 'Noite',
      skyMultiplier: THREE.MathUtils.lerp(1.0, 0.16, nightFactor),
      ambientIntensity: THREE.MathUtils.lerp(0.72, 0.18, nightFactor),
      sunIntensity: THREE.MathUtils.lerp(0.85, 0.14, nightFactor),
      tintColor: nightSky.clone().lerp(dawnSky, 1.0 - nightFactor),
      cloudColor: nightFactor > 0.5 ? 0x394263 : 0xffffff
    };
  }
}

const MAX_PIGS = 10;
let mobSpawnTimer = 0;

let isChatOpen = false;
const chatContainer = document.getElementById('game-chat-container');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');

function addChatMessage(text, isError = false) {
  if (!chatMessages || !chatContainer) return;
  chatContainer.style.display = 'block';
  const msgEl = document.createElement('div');
  msgEl.className = isError ? 'chat-msg error' : 'chat-msg';
  msgEl.textContent = text;
  chatMessages.appendChild(msgEl);

  while (chatMessages.children.length > 8) {
    chatMessages.removeChild(chatMessages.firstChild);
  }

  setTimeout(() => {
    if (msgEl.parentNode) msgEl.remove();
    if (!isChatOpen && chatMessages.children.length === 0) {
      chatContainer.style.display = 'none';
    }
  }, 7000);
}

function openGameChat(prefill = '') {
  if (!chatContainer || !chatInput) return;
  isChatOpen = true;
  isGamePaused = true;
  chatContainer.style.display = 'block';
  chatInput.style.display = 'block';
  chatInput.value = prefill;
  if (document.exitPointerLock) document.exitPointerLock();
  setTimeout(() => chatInput.focus(), 10);
}

function closeGameChat(returnToGame = true) {
  if (!chatInput) return;
  isChatOpen = false;
  chatInput.style.display = 'none';
  chatInput.value = '';
  if (chatMessages && chatMessages.children.length === 0) {
    chatContainer.style.display = 'none';
  }
  if (returnToGame && !isPlayerDead && renderer) {
    isGamePaused = false;
    renderer.domElement.requestPointerLock();
  }
}

function processChatSubmit(rawText) {
  const text = rawText.trim();
  if (!text) return;

  if (text.startsWith('/')) {
    const parts = text.split(/\s+/);
    const cmd = parts[0].toLowerCase();

    if (cmd === '/seed') {
      const world = worlds.find(w => w.id === selectedWorldId);
      const displaySeed = (world && world.seed) ? world.seed : currentWorldSeed;
      addChatMessage(`Semente: [${displaySeed}]`);
      return;
    }

    if (cmd === '/time') {
      const sub = (parts[1] || '').toLowerCase();
      const presets = {
        day: 1000,
        noon: 6000,
        sunset: 12000,
        night: 13000,
        midnight: 18000
      };

      if (sub === 'set') {
        if (!activeWorldCheats) {
          addChatMessage("Você não tem permissão para usar este comando (Cheats OFF).", true);
          return;
        }
        const valArg = (parts[2] || '').toLowerCase();
        if (!valArg) {
          addChatMessage("Uso incorreto: /time set <day|noon|sunset|night|midnight|ticks>", true);
          return;
        }
        let targetTicks = null;
        if (Object.prototype.hasOwnProperty.call(presets, valArg)) {
          targetTicks = presets[valArg];
        } else if (!isNaN(parseInt(valArg, 10))) {
          targetTicks = parseInt(valArg, 10);
        }

        if (targetTicks === null || isNaN(targetTicks)) {
          addChatMessage("Horário ou valor de ticks inválido.", true);
          return;
        }

        setWorldTimeByTicks(targetTicks);
        const normalizedDayTicks = ((targetTicks % TICKS_PER_DAY) + TICKS_PER_DAY) % TICKS_PER_DAY;
        addChatMessage(`Tempo alterado para ${normalizedDayTicks}`);
        return;
      }

      if (sub === 'add') {
        if (!activeWorldCheats) {
          addChatMessage("Você não tem permissão para usar este comando (Cheats OFF).", true);
          return;
        }
        const addTicks = parseInt(parts[2], 10);
        if (isNaN(addTicks)) {
          addChatMessage("Uso incorreto: /time add <ticks>", true);
          return;
        }
        const currentDayTicks = Math.floor(((worldTimeSeconds % DAY_CYCLE_DURATION) / DAY_CYCLE_DURATION) * TICKS_PER_DAY);
        const nextTicks = currentDayTicks + addTicks;
        setWorldTimeByTicks(nextTicks);
        const normalizedDayTicks = ((nextTicks % TICKS_PER_DAY) + TICKS_PER_DAY) % TICKS_PER_DAY;
        addChatMessage(`Tempo alterado para ${normalizedDayTicks}`);
        return;
      }

      if (sub === 'query') {
        const qType = (parts[2] || 'daytime').toLowerCase();
        if (qType === 'daytime') {
          const currentDayTicks = Math.floor(((worldTimeSeconds % DAY_CYCLE_DURATION) / DAY_CYCLE_DURATION) * TICKS_PER_DAY);
          addChatMessage(`O tempo atual é ${currentDayTicks}`);
          return;
        }
        if (qType === 'gametime') {
          addChatMessage(`O tempo atual é ${Math.floor(totalTicksElapsed)}`);
          return;
        }
        addChatMessage("Uso incorreto: /time query <daytime|gametime>", true);
        return;
      }

      addChatMessage("Uso: /time <set|add|query> ...", true);
      return;
    }

    if (cmd === '/tp') {
      if (!activeWorldCheats) {
        addChatMessage("Você não tem permissão para usar este comando (Cheats OFF).", true);
        return;
      }

      if (parts.length < 4) {
        addChatMessage("Uso incorreto: /tp <x> <y> <z>", true);
        return;
      }

      const parseCoord = (val, current) => {
        if (val === '~') return current;
        if (val.startsWith('~')) {
          const offset = parseFloat(val.slice(1));
          return isNaN(offset) ? current : current + offset;
        }
        return parseFloat(val);
      };

      const tx = parseCoord(parts[1], playerPosition.x);
      const ty = parseCoord(parts[2], playerPosition.y - PLAYER_HEIGHT);
      const tz = parseCoord(parts[3], playerPosition.z);

      if (isNaN(tx) || isNaN(ty) || isNaN(tz)) {
        addChatMessage("Coordenadas inválidas.", true);
        return;
      }

      playerPosition.set(tx, ty + PLAYER_HEIGHT, tz);
      playerVelocityY = 0;
      addChatMessage(`${playerName} teleportado para ${tx.toFixed(1)}, ${ty.toFixed(1)}, ${tz.toFixed(1)}`);
    } else {
      addChatMessage(`Comando desconhecido: ${cmd}`, true);
    }
  } else {
    addChatMessage(`<${playerName}> ${text}`);
  }
}

chatInput?.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    e.preventDefault();
    processChatSubmit(chatInput.value);
    closeGameChat(true);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeGameChat(true);
  }
});

function playRandomHitSound() {
  const hitSounds = [document.getElementById('hit-sound-1'), document.getElementById('hit-sound-2'), document.getElementById('hit-sound-3')].filter(s => s !== null);
  if (hitSounds.length > 0) {
    const sound = hitSounds[Math.floor(Math.random() * hitSounds.length)];
    sound.currentTime = 0; sound.play().catch(() => {});
  }
}

function updateHUD() {
  document.querySelectorAll('.heart').forEach((heart, index) => {
    const val = (index + 1) * 2;
    heart.className = 'heart';
    if (playerHealth >= val) heart.classList.add('full');
    else if (playerHealth === val - 1) heart.classList.add('half');
    else heart.classList.add('empty');
  });
  const foodIcons = document.querySelectorAll('.food');
  foodIcons.forEach((food, index) => {
    const val = (foodIcons.length - index) * 2;
    food.className = 'food';
    if (playerFood >= val) food.classList.add('full');
    else if (playerFood === val - 1) food.classList.add('half');
    else food.classList.add('empty');
  });
}

function addExhaustion(amount) {
  if (typeof currentDiff !== 'undefined' && currentDiff === 0) return;
  if (isPlayerDead || isGamePaused) return;

  playerExhaustion += amount;
  while (playerExhaustion >= 4.0) {
    playerExhaustion -= 4.0;
    if (playerSaturation > 0) {
      playerSaturation = Math.max(0, playerSaturation - 1.0);
    } else if (playerFood > 0) {
      playerFood = Math.max(0, playerFood - 1);
      updateHUD();
    }
  }
}

function updateNaturalRegeneration(delta) {
  if (isPlayerDead || playerHealth <= 0) {
    regenTimer = 0;
    starvationTimer = 0;
    return;
  }

  if (playerHealth < 20 && playerFood >= 18) {
    regenTimer += delta;
    if (regenTimer >= REGEN_INTERVAL) {
      regenTimer -= REGEN_INTERVAL;
      playerHealth = Math.min(20, playerHealth + 1);
      addExhaustion(6.0);
      updateHUD();
    }
  } else {
    regenTimer = 0;
  }

  if (playerFood === 0 && (typeof currentDiff === 'undefined' || currentDiff > 0)) {
    starvationTimer += delta;
    if (starvationTimer >= 4.0) {
      starvationTimer = 0;
      const minHealth = currentDiff === 1 ? 10 : (currentDiff === 2 ? 1 : 0);
      if (playerHealth > minHealth) {
        playerHealth = Math.max(minHealth, playerHealth - 1);
        updateHUD();
        playRandomHitSound();
        if (playerHealth <= 0) triggerPlayerDeath("Você morreu de fome");
      }
    }
  } else {
    starvationTimer = 0;
  }
}

function triggerPlayerDeath(reason = "Espetado por um cacto") {
  if (isPlayerDead) return;
  isPlayerDead = true; isGamePaused = true;
  closeGameChat(false);
  playerInventory = new Array(36).fill(null);
  craftingGrid = new Array(4).fill(null); craftingResult = null;
  tableCraftingGrid = new Array(9).fill(null); tableCraftingResult = null;
  heldItem = null;
  updateCursorItemVisual(); renderHotbarItems();
  document.getElementById('inventory-screen').classList.remove('active');
  document.getElementById('crafting-table-screen').classList.remove('active');
  if (document.getElementById('furnace-screen')) document.getElementById('furnace-screen').classList.remove('active');
  isInventoryOpen = false; isCraftingTableOpen = false; isFurnaceOpen = false; activeFurnaceKey = null;
  document.querySelector('.death-subtitle').textContent = reason;
  document.getElementById('death-screen').classList.add('active');
  if (document.exitPointerLock) document.exitPointerLock();
}

let isInventoryOpen = false, isCraftingTableOpen = false, isFurnaceOpen = false, activeHotbarSlot = 0;
let activeFurnaceKey = null;
const furnacesData = new Map();
let playerInventory = new Array(36).fill(null);
let craftingGrid = new Array(4).fill(null), craftingResult = null;
let tableCraftingGrid = new Array(9).fill(null), tableCraftingResult = null;
let heldItem = null, isRightDragging = false, dragVisitedSlots = new Set();
const ASSET_BASE = 'https://assets.mcasset.cloud/1.20.4/assets/minecraft/textures';
const WATER_STATIC_URL = `${ASSET_BASE}/block/water_still.png`;
const WATER_FLOW_URL = `${ASSET_BASE}/block/water_flow.png`;

const ORE_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block';
const ITEM_BASE = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item';

const blockIcons = {
  stone: `${ASSET_BASE}/block/stone.png`, cobblestone: `${ASSET_BASE}/block/cobblestone.png`,
  coal_ore: `${ORE_BASE}/coal_ore.png`,
  iron_ore: `${ORE_BASE}/iron_ore.png`,
  copper_ore: `${ORE_BASE}/copper_ore.png`,
  gold_ore: `${ORE_BASE}/gold_ore.png`,
  lapis_ore: `${ORE_BASE}/lapis_ore.png`,
  emerald_ore: `${ORE_BASE}/emerald_ore.png`,
  redstone_ore: `${ORE_BASE}/redstone_ore.png`,
  diamond_ore: `${ORE_BASE}/diamond_ore.png`,
  coal: `${ITEM_BASE}/coal.png`,
  raw_iron: `${ITEM_BASE}/raw_iron.png`,
  raw_gold: `${ITEM_BASE}/raw_gold.png`,
  raw_copper: `${ITEM_BASE}/raw_copper.png`,
  iron_ingot: `${ITEM_BASE}/iron_ingot.png`,
  gold_ingot: `${ITEM_BASE}/gold_ingot.png`,
  copper_ingot: `${ITEM_BASE}/copper_ingot.png`,
  lapis_lazuli: `${ITEM_BASE}/lapis_lazuli.png`,
  redstone: `${ITEM_BASE}/redstone.png`,
  diamond: `${ITEM_BASE}/diamond.png`,
  emerald: `${ITEM_BASE}/emerald.png`,
  porkchop: 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/porkchop.png',
  cooked_porkchop: 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/cooked_porkchop.png',
  oak_boat: 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/oak_boat.png',
  dirt: `${ASSET_BASE}/block/dirt.png`, grass: `${ASSET_BASE}/block/grass_block_side.png`,
  sand: `${ORE_BASE}/sand.png`,
  cactus: `${ORE_BASE}/cactus_side.png`,
  water: WATER_STATIC_URL,
  wood: `${ASSET_BASE}/block/oak_log.png`, planks: `${ASSET_BASE}/block/oak_planks.png`,
  crafting_table: `${ASSET_BASE}/block/crafting_table_front.png`,
  furnace: `${ORE_BASE}/furnace_front.png`,
  torch: `${ORE_BASE}/torch.png`,
  leaf: `${ASSET_BASE}/block/oak_leaves.png`,
  stick: `${ASSET_BASE}/item/stick.png`, wooden_sword: `${ASSET_BASE}/item/wooden_sword.png`,
  wooden_pickaxe: `${ASSET_BASE}/item/wooden_pickaxe.png`,
  stone_pickaxe: `${ITEM_BASE}/stone_pickaxe.png`,
  golden_pickaxe: `${ITEM_BASE}/golden_pickaxe.png`,
  iron_pickaxe: `${ITEM_BASE}/iron_pickaxe.png`,
  diamond_pickaxe: `${ITEM_BASE}/diamond_pickaxe.png`
};

const blockNames = {
  stone: 'Pedra', cobblestone: 'Pedregulho',
  coal_ore: 'Minério de Carvão',
  iron_ore: 'Minério de Ferro',
  copper_ore: 'Minério de Cobre',
  gold_ore: 'Minério de Ouro',
  lapis_ore: 'Minério de Lápis-Lazúli',
  emerald_ore: 'Minério de Esmeralda',
  redstone_ore: 'Minério de Redstone',
  diamond_ore: 'Minério de Diamante',
  coal: 'Carvão',
  raw_iron: 'Ferro Bruto',
  raw_gold: 'Ouro Bruto',
  raw_copper: 'Cobre Bruto',
  iron_ingot: 'Barra de Ferro',
  gold_ingot: 'Barra de Ouro',
  copper_ingot: 'Barra de Cobre',
  lapis_lazuli: 'Lápis-Lazúli',
  redstone: 'Pó de Redstone',
  diamond: 'Diamante',
  emerald: 'Esmeralda',
  porkchop: 'Costeleta de Porco Crua',
  cooked_porkchop: 'Costeleta de Porco Assada',
  oak_boat: 'Bote de Carvalho',
  dirt: 'Terra', grass: 'Bloco de Grama',
  sand: 'Areia', cactus: 'Cacto', water: 'Água', wood: 'Madeira de Carvalho', planks: 'Tábuas de Carvalho',
  crafting_table: 'Bancada de Trabalho', furnace: 'Fornalha',
  torch: 'Tocha', leaf: 'Folhas de Carvalho', stick: 'Graveto',
  wooden_sword: 'Espada de Madeira',
  wooden_pickaxe: 'Picareta de Madeira',
  stone_pickaxe: 'Picareta de Pedra',
  golden_pickaxe: 'Picareta de Ouro',
  iron_pickaxe: 'Picareta de Ferro',
  diamond_pickaxe: 'Picareta de Diamante'
};

const unstackableItems = new Set([
  'wooden_sword', 'wooden_pickaxe', 'stone_pickaxe', 'golden_pickaxe', 'iron_pickaxe', 'diamond_pickaxe',
  'oak_boat'
]);

const nonPlaceableItems = new Set([
  'stick', 'coal', 'raw_iron', 'raw_gold', 'raw_copper', 'iron_ingot', 'gold_ingot', 'copper_ingot', 'lapis_lazuli', 'redstone', 'diamond', 'emerald',
  'porkchop', 'cooked_porkchop',
  ...unstackableItems
]);

const FOOD_VALUES = {
  porkchop: { food: 3, saturation: 1.8 },
  cooked_porkchop: { food: 8, saturation: 12.8 }
};

function tryEatHeldItem() {
  const currentSlotItem = playerInventory[activeHotbarSlot];
  if (!currentSlotItem) return false;
  const foodData = FOOD_VALUES[currentSlotItem.type];
  if (!foodData) return false;

  if (playerFood >= 20) return false;

  playerFood = Math.min(20, playerFood + foodData.food);
  playerSaturation = Math.min(playerFood, (typeof playerSaturation !== 'undefined' ? playerSaturation : 5.0) + foodData.saturation);

  currentSlotItem.count -= 1;
  if (currentSlotItem.count <= 0) playerInventory[activeHotbarSlot] = null;

  updateHUD();
  renderHotbarItems();
  triggerHandSwing();
  return true;
}

document.addEventListener('mouseup', (e) => { if (e.button === 2) { isRightDragging = false; dragVisitedSlots.clear(); } });
document.addEventListener('mousemove', (e) => {
  const cursorEl = document.getElementById('cursor-item');
  if (cursorEl && heldItem) { cursorEl.style.left = `${e.clientX}px`; cursorEl.style.top = `${e.clientY}px`; }
});

function updateCursorItemVisual() {
  const cursorEl = document.getElementById('cursor-item');
  if (!cursorEl) return;
  if (heldItem) {
    cursorEl.style.display = 'block';
    cursorEl.style.backgroundImage = `url('${blockIcons[heldItem.type]}')`;
    cursorEl.innerHTML = heldItem.count > 1 ? `<span class="item-count">${heldItem.count}</span>` : '';
  } else {
    cursorEl.style.display = 'none'; cursorEl.innerHTML = '';
  }
}

function addItemToInventory(type, amount = 1) {
  const maxStack = unstackableItems.has(type) ? 1 : 64;
  for (let i = 0; i < 36; i++) {
    if (playerInventory[i] && playerInventory[i].type === type && playerInventory[i].count < maxStack) {
      const space = maxStack - playerInventory[i].count;
      const toAdd = Math.min(space, amount);
      playerInventory[i].count += toAdd; amount -= toAdd;
      if (amount <= 0) break;
    }
  }
  if (amount > 0) {
    for (let i = 0; i < 36; i++) {
      if (!playerInventory[i]) {
        const toAdd = Math.min(maxStack, amount);
        playerInventory[i] = { type, count: toAdd }; amount -= toAdd;
        if (amount <= 0) break;
      }
    }
  }
  renderHotbarItems();
  if (isInventoryOpen) buildInventoryUI();
  if (isCraftingTableOpen) buildCraftingTableUI();
}

function renderHotbarItems() {
  document.querySelectorAll('.hotbar-slot').forEach((slot, idx) => {
    const item = playerInventory[idx];
    slot.innerHTML = '';
    if (item && blockIcons[item.type]) {
      slot.style.backgroundImage = `url('${blockIcons[item.type]}')`;
      if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`;
    } else {
      slot.style.backgroundImage = 'none';
    }
  });
  updateHotbarSelection();
}

function updateHotbarSelection() {
  const selector = document.getElementById('hotbar-selector');
  if (selector) selector.style.left = `${-2 + (activeHotbarSlot * 40)}px`;
  const currentItem = playerInventory[activeHotbarSlot];
  selectedBlockType = currentItem ? currentItem.type : null;
  const nameDisplay = document.getElementById('selected-item-name');
  if (nameDisplay) nameDisplay.textContent = currentItem ? blockNames[currentItem.type] : '';
}

function checkCraftingRecipe() {
  const nonEmpty = craftingGrid.map((item, idx) => item ? { ...item, idx } : null).filter(Boolean);
  if (nonEmpty.length === 1 && nonEmpty[0].type === 'wood') { craftingResult = { type: 'planks', count: 4 }; return; }
  if (nonEmpty.length === 2 && nonEmpty.every(i => i.type === 'planks')) {
    if (new Set(nonEmpty.map(i => i.idx % 2)).size === 1) { craftingResult = { type: 'stick', count: 4 }; return; }
  }
  if (nonEmpty.length === 2) {
    const sorted = [...nonEmpty].sort((a, b) => a.idx - b.idx);
    if (sorted[0].type === 'coal' && sorted[1].type === 'stick' && sorted[1].idx - sorted[0].idx === 2) {
      craftingResult = { type: 'torch', count: 4 };
      return;
    }
  }
  if (nonEmpty.length === 4 && nonEmpty.every(i => i.type === 'planks')) { craftingResult = { type: 'crafting_table', count: 1 }; return; }
  craftingResult = null;
}

function checkTableCraftingRecipe() {
  const grid = tableCraftingGrid;
  const nonEmpty = grid.map((item, idx) => item ? { ...item, idx } : null).filter(Boolean);
  if (nonEmpty.length === 1 && nonEmpty[0].type === 'wood') { tableCraftingResult = { type: 'planks', count: 4 }; return; }
  if (nonEmpty.length === 2 && nonEmpty.every(i => i.type === 'planks')) {
    if (Math.abs(nonEmpty[0].idx - nonEmpty[1].idx) === 3) { tableCraftingResult = { type: 'stick', count: 4 }; return; }
  }
  if (nonEmpty.length === 2) {
    const sorted = [...nonEmpty].sort((a, b) => a.idx - b.idx);
    if (sorted[0].type === 'coal' && sorted[1].type === 'stick' && sorted[1].idx - sorted[0].idx === 3) {
      tableCraftingResult = { type: 'torch', count: 4 };
      return;
    }
  }
  for (let col = 0; col < 3; col++) {
    if (nonEmpty.length === 3 && grid[col]?.type === 'planks' && grid[col + 3]?.type === 'planks' && grid[col + 6]?.type === 'stick') {
      tableCraftingResult = { type: 'wooden_sword', count: 1 }; return;
    }
  }
  if (nonEmpty.length === 5 && grid[4]?.type === 'stick' && grid[7]?.type === 'stick') {
    const topTypes = [grid[0]?.type, grid[1]?.type, grid[2]?.type];
    if (topTypes.every(t => t === 'planks')) { tableCraftingResult = { type: 'wooden_pickaxe', count: 1 }; return; }
    if (topTypes.every(t => t === 'cobblestone')) { tableCraftingResult = { type: 'stone_pickaxe', count: 1 }; return; }
    if (topTypes.every(t => t === 'iron_ingot')) { tableCraftingResult = { type: 'iron_pickaxe', count: 1 }; return; }
    if (topTypes.every(t => t === 'gold_ingot')) { tableCraftingResult = { type: 'golden_pickaxe', count: 1 }; return; }
    if (topTypes.every(t => t === 'diamond')) { tableCraftingResult = { type: 'diamond_pickaxe', count: 1 }; return; }
  }
  const boatRow1 = nonEmpty.length === 5 &&
    grid[0]?.type === 'planks' && !grid[1] && grid[2]?.type === 'planks' &&
    grid[3]?.type === 'planks' && grid[4]?.type === 'planks' && grid[5]?.type === 'planks';
  const boatRow2 = nonEmpty.length === 5 &&
    grid[3]?.type === 'planks' && !grid[4] && grid[5]?.type === 'planks' &&
    grid[6]?.type === 'planks' && grid[7]?.type === 'planks' && grid[8]?.type === 'planks';
  if (boatRow1 || boatRow2) {
    tableCraftingResult = { type: 'oak_boat', count: 1 };
    return;
  }
  if (nonEmpty.length === 8 && !grid[4] && nonEmpty.every(i => i.type === 'cobblestone')) {
    tableCraftingResult = { type: 'furnace', count: 1 }; return;
  }
  if (nonEmpty.length === 4 && nonEmpty.every(i => i.type === 'planks')) { tableCraftingResult = { type: 'crafting_table', count: 1 }; return; }
  tableCraftingResult = null;
}

function consumeOneFromEachNonEmpty(gridArray) {
  for (let i = 0; i < gridArray.length; i++) {
    if (gridArray[i]) { gridArray[i].count -= 1; if (gridArray[i].count <= 0) gridArray[i] = null; }
  }
}

function handleLeftClickSlot(arrayRef, index) {
  const slotItem = arrayRef[index];
  const maxStack = (heldItem && unstackableItems.has(heldItem.type)) ? 1 : 64;
  if (!heldItem && slotItem) { heldItem = { ...slotItem }; arrayRef[index] = null; }
  else if (heldItem && !slotItem) { arrayRef[index] = { ...heldItem }; heldItem = null; }
  else if (heldItem && slotItem) {
    if (heldItem.type === slotItem.type && slotItem.count < maxStack) {
      const space = maxStack - slotItem.count;
      const move = Math.min(space, heldItem.count);
      slotItem.count += move; heldItem.count -= move;
      if (heldItem.count <= 0) heldItem = null;
    } else {
      arrayRef[index] = { ...heldItem }; heldItem = { ...slotItem };
    }
  }
  refreshInventoryState();
}

function handleRightDragSlot(arrayRef, index, slotUniqueId) {
  const slotItem = arrayRef[index];
  if (!heldItem && slotItem && !isRightDragging) {
    const half = Math.ceil(slotItem.count / 2);
    heldItem = { type: slotItem.type, count: half };
    slotItem.count -= half; if (slotItem.count <= 0) arrayRef[index] = null;
    refreshInventoryState(); return;
  }
  if (heldItem && !dragVisitedSlots.has(slotUniqueId)) {
    const maxStack = unstackableItems.has(heldItem.type) ? 1 : 64;
    if (!slotItem) { arrayRef[index] = { type: heldItem.type, count: 1 }; heldItem.count -= 1; dragVisitedSlots.add(slotUniqueId); }
    else if (slotItem.type === heldItem.type && slotItem.count < maxStack) { slotItem.count += 1; heldItem.count -= 1; dragVisitedSlots.add(slotUniqueId); }
    if (heldItem.count <= 0) heldItem = null;
    refreshInventoryState();
  }
}

const SMELTING_RECIPES = {
  raw_iron: 'iron_ingot',
  iron_ore: 'iron_ingot',
  raw_gold: 'gold_ingot',
  gold_ore: 'gold_ingot',
  raw_copper: 'copper_ingot',
  copper_ore: 'copper_ingot',
  cobblestone: 'stone',
  sand: 'glass',
  porkchop: 'cooked_porkchop'
};

const FUEL_BURN_TIMES = {
  coal: 80,
  planks: 15,
  wood: 15,
  stick: 5,
  crafting_table: 15
};

const COOK_DURATION = 10.0;

function getOrCreateFurnaceState(key) {
  if (!furnacesData.has(key)) {
    furnacesData.set(key, {
      slots: [null, null, null],
      burnTime: 0,
      maxBurnTime: 0,
      cookTime: 0
    });
  }
  return furnacesData.get(key);
}

function ensureFurnaceScreenDOM() {
  if (document.getElementById('furnace-screen')) return;

  const style = document.createElement('style');
  style.textContent = `
    #furnace-screen {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      z-index: 900;
      align-items: center;
      justify-content: center;
    }
    #furnace-screen.active { display: flex; }
    .furnace-gui-window {
      position: relative;
      width: 352px;
      height: 332px;
      background-image: url('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/gui/container/blast_furnace.png');
      background-size: 512px 512px;
      background-position: 0 0;
      image-rendering: pixelated;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8);
      font-family: 'Minecraft', monospace, sans-serif;
      user-select: none;
    }
    .furnace-title {
      position: absolute;
      top: 10px;
      width: 100%;
      text-align: center;
      color: #404040;
      font-size: 14px;
      font-weight: bold;
      pointer-events: none;
    }
    .furnace-inv-label {
      position: absolute;
      left: 16px;
      top: 142px;
      color: #404040;
      font-size: 13px;
      pointer-events: none;
    }
    .furnace-slot-pos {
      position: absolute !important;
      width: 32px;
      height: 32px;
    }
    .furnace-flame-bar {
      position: absolute;
      left: 112px;
      top: 72px;
      width: 28px;
      height: 28px;
      overflow: hidden;
      pointer-events: none;
    }
    .furnace-flame-fill {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 28px;
      height: 0%;
      background: linear-gradient(to top, #ff4500, #ffae00, #fff275);
      opacity: 0.92;
      box-shadow: 0 0 6px #ff7700;
    }
    .furnace-arrow-bar {
      position: absolute;
      left: 158px;
      top: 68px;
      width: 48px;
      height: 34px;
      overflow: hidden;
      pointer-events: none;
    }
    .furnace-arrow-fill {
      width: 0%;
      height: 100%;
      background: rgba(255, 255, 255, 0.85);
      clip-path: polygon(0 30%, 62% 30%, 62% 5%, 100% 50%, 62% 95%, 62% 70%, 0 70%);
    }
    .furnace-grid-main {
      position: absolute;
      left: 16px;
      top: 168px;
      display: grid;
      grid-template-columns: repeat(9, 36px);
      grid-template-rows: repeat(3, 36px);
    }
    .furnace-grid-hotbar {
      position: absolute;
      left: 16px;
      top: 284px;
      display: grid;
      grid-template-columns: repeat(9, 36px);
    }
  `;
  document.head.appendChild(style);

  const screen = document.createElement('div');
  screen.id = 'furnace-screen';
  screen.innerHTML = `
    <div class="furnace-gui-window">
      <div class="furnace-title">Fornalha</div>
      <div id="furnace-slot-input" class="inv-slot furnace-slot-pos" style="left: 112px; top: 34px;"></div>
      <div class="furnace-flame-bar"><div id="furnace-flame-fill" class="furnace-flame-fill"></div></div>
      <div id="furnace-slot-fuel" class="inv-slot furnace-slot-pos" style="left: 112px; top: 106px;"></div>
      <div class="furnace-arrow-bar"><div id="furnace-arrow-fill" class="furnace-arrow-fill"></div></div>
      <div id="furnace-slot-output" class="inv-slot furnace-slot-pos" style="left: 232px; top: 70px;"></div>
      <div class="furnace-inv-label">Inventário</div>
      <div id="furnace-main-grid" class="furnace-grid-main"></div>
      <div id="furnace-hotbar-grid" class="furnace-grid-hotbar"></div>
    </div>
  `;
  document.body.appendChild(screen);
}

function updateFurnaceVisualProgress(state) {
  const flameEl = document.getElementById('furnace-flame-fill');
  const arrowEl = document.getElementById('furnace-arrow-fill');
  if (flameEl) {
    const flamePct = state.maxBurnTime > 0 ? Math.max(0, Math.min(100, (state.burnTime / state.maxBurnTime) * 100)) : 0;
    flameEl.style.height = `${flamePct}%`;
  }
  if (arrowEl) {
    const cookPct = Math.max(0, Math.min(100, (state.cookTime / COOK_DURATION) * 100));
    arrowEl.style.width = `${cookPct}%`;
  }
}

function buildFurnaceUI() {
  ensureFurnaceScreenDOM();
  if (!activeFurnaceKey) return;
  const state = getOrCreateFurnaceState(activeFurnaceKey);

  const renderSingleSlot = (el, slotIdx, slotId) => {
    if (!el) return;
    const newEl = el.cloneNode(false);
    el.parentNode.replaceChild(newEl, el);
    const item = state.slots[slotIdx];
    if (item && blockIcons[item.type]) {
      newEl.style.backgroundImage = `url('${blockIcons[item.type]}')`;
      if (item.count > 1) newEl.innerHTML = `<span class="item-count">${item.count}</span>`;
    } else {
      newEl.style.backgroundImage = 'none';
      newEl.innerHTML = '';
    }

    if (slotIdx === 2) {
      newEl.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (e.button !== 0 || !state.slots[2]) return;
        const outItem = state.slots[2];
        const maxStack = unstackableItems.has(outItem.type) ? 1 : 64;
        if (!heldItem) {
          heldItem = { ...outItem };
          state.slots[2] = null;
        } else if (heldItem.type === outItem.type && heldItem.count < maxStack) {
          const move = Math.min(maxStack - heldItem.count, outItem.count);
          heldItem.count += move;
          outItem.count -= move;
          if (outItem.count <= 0) state.slots[2] = null;
        }
        refreshInventoryState();
      });
    } else {
      attachSlotEvents(newEl, state.slots, slotIdx, slotId);
    }
  };

  renderSingleSlot(document.getElementById('furnace-slot-input'), 0, 'furnace_in');
  renderSingleSlot(document.getElementById('furnace-slot-fuel'), 1, 'furnace_fuel');
  renderSingleSlot(document.getElementById('furnace-slot-output'), 2, 'furnace_out');
  updateFurnaceVisualProgress(state);

  const mainGrid = document.getElementById('furnace-main-grid');
  const hotbarGrid = document.getElementById('furnace-hotbar-grid');
  if (!mainGrid || !hotbarGrid) return;
  mainGrid.innerHTML = '';
  hotbarGrid.innerHTML = '';

  for (let i = 9; i < 36; i++) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot';
    const item = playerInventory[i];
    if (item) {
      slot.style.backgroundImage = `url('${blockIcons[item.type]}')`;
      if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`;
    }
    attachSlotEvents(slot, playerInventory, i, `furn_inv_${i}`);
    mainGrid.appendChild(slot);
  }

  for (let i = 0; i < 9; i++) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot';
    const item = playerInventory[i];
    if (item) {
      slot.style.backgroundImage = `url('${blockIcons[item.type]}')`;
      if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`;
    }
    attachSlotEvents(slot, playerInventory, i, `furn_hotbar_${i}`);
    hotbarGrid.appendChild(slot);
  }
}

function updateFurnaces(delta) {
  furnacesData.forEach((state, key) => {
    if (!worldBlocks.has(key) || blockTypesMap.get(key) !== 'furnace') {
      furnacesData.delete(key);
      return;
    }

    const inputItem = state.slots[0];
    const fuelItem = state.slots[1];
    const outputItem = state.slots[2];
    const resultType = inputItem ? SMELTING_RECIPES[inputItem.type] : null;
    const canSmelt = Boolean(
      resultType &&
      (!outputItem || (outputItem.type === resultType && outputItem.count < 64))
    );

    let uiChanged = false;

    if (state.burnTime > 0) {
      state.burnTime = Math.max(0, state.burnTime - delta);
    }

    if (state.burnTime <= 0 && canSmelt && fuelItem && FUEL_BURN_TIMES[fuelItem.type]) {
      const burnSecs = FUEL_BURN_TIMES[fuelItem.type];
      state.burnTime = burnSecs;
      state.maxBurnTime = burnSecs;
      fuelItem.count -= 1;
      if (fuelItem.count <= 0) state.slots[1] = null;
      uiChanged = true;
    }

    if (state.burnTime > 0 && canSmelt) {
      state.cookTime += delta;
      if (state.cookTime >= COOK_DURATION) {
        state.cookTime = 0;
        if (!state.slots[2]) {
          state.slots[2] = { type: resultType, count: 1 };
        } else {
          state.slots[2].count += 1;
        }
        inputItem.count -= 1;
        if (inputItem.count <= 0) state.slots[0] = null;
        uiChanged = true;
      }
    } else if (!canSmelt) {
      state.cookTime = 0;
    }

    if (isFurnaceOpen && activeFurnaceKey === key) {
      if (uiChanged) {
        buildFurnaceUI();
      } else {
        updateFurnaceVisualProgress(state);
      }
    }
  });
}

function refreshInventoryState() {
  checkCraftingRecipe(); checkTableCraftingRecipe();
  updateCursorItemVisual(); renderHotbarItems();
  if (isInventoryOpen) buildInventoryUI();
  if (isCraftingTableOpen) buildCraftingTableUI();
  if (isFurnaceOpen) buildFurnaceUI();
}

function attachSlotEvents(slotEl, arrayRef, index, slotUniqueId) {
  slotEl.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (e.button === 0) handleLeftClickSlot(arrayRef, index);
    else if (e.button === 2) { isRightDragging = true; dragVisitedSlots.clear(); handleRightDragSlot(arrayRef, index, slotUniqueId); }
  });
  slotEl.addEventListener('mouseenter', () => { if (isRightDragging && heldItem) handleRightDragSlot(arrayRef, index, slotUniqueId); });
}

function buildInventoryUI() {
  const mainGrid = document.getElementById('inv-main-grid');
  const invHotbar = document.getElementById('inv-hotbar-grid');
  const craftGridEl = document.getElementById('inv-craft-grid');
  const craftResultEl = document.getElementById('inv-craft-result');
  if (!mainGrid || !invHotbar) return;
  mainGrid.innerHTML = ''; invHotbar.innerHTML = ''; if (craftGridEl) craftGridEl.innerHTML = '';

  if (craftGridEl) {
    for (let i = 0; i < 4; i++) {
      const slot = document.createElement('div'); slot.className = 'inv-slot';
      const item = craftingGrid[i];
      if (item) { slot.style.backgroundImage = `url('${blockIcons[item.type]}')`; if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`; }
      attachSlotEvents(slot, craftingGrid, i, `craft_${i}`);
      craftGridEl.appendChild(slot);
    }
  }

  if (craftResultEl) {
    craftResultEl.innerHTML = '';
    if (craftingResult) {
      craftResultEl.style.backgroundImage = `url('${blockIcons[craftingResult.type]}')`;
      if (craftingResult.count > 1) craftResultEl.innerHTML = `<span class="item-count">${craftingResult.count}</span>`;
      craftResultEl.onmousedown = (e) => {
        if (e.button !== 0) return;
        const maxStack = unstackableItems.has(craftingResult.type) ? 1 : 64;
        if (!heldItem) heldItem = { ...craftingResult };
        else if (heldItem.type === craftingResult.type && heldItem.count + craftingResult.count <= maxStack) heldItem.count += craftingResult.count;
        else return;
        consumeOneFromEachNonEmpty(craftingGrid);
        refreshInventoryState();
      };
    } else { craftResultEl.style.backgroundImage = 'none'; craftResultEl.onmousedown = null; }
  }

  for (let i = 9; i < 36; i++) {
    const slot = document.createElement('div'); slot.className = 'inv-slot';
    const item = playerInventory[i];
    if (item) { slot.style.backgroundImage = `url('${blockIcons[item.type]}')`; if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`; }
    attachSlotEvents(slot, playerInventory, i, `inv_${i}`);
    mainGrid.appendChild(slot);
  }

  for (let i = 0; i < 9; i++) {
    const slot = document.createElement('div'); slot.className = 'inv-slot';
    const item = playerInventory[i];
    if (item) { slot.style.backgroundImage = `url('${blockIcons[item.type]}')`; if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`; }
    attachSlotEvents(slot, playerInventory, i, `hotbar_${i}`);
    invHotbar.appendChild(slot);
  }
}

function buildCraftingTableUI() {
  const mainGrid = document.getElementById('craft-table-main-grid');
  const invHotbar = document.getElementById('craft-table-hotbar-grid');
  const craftGridEl = document.getElementById('craft-table-3x3-grid');
  const craftResultEl = document.getElementById('craft-table-result');
  if (!mainGrid || !invHotbar) return;
  mainGrid.innerHTML = ''; invHotbar.innerHTML = ''; if (craftGridEl) craftGridEl.innerHTML = '';

  if (craftGridEl) {
    for (let i = 0; i < 9; i++) {
      const slot = document.createElement('div'); slot.className = 'inv-slot';
      const item = tableCraftingGrid[i];
      if (item) { slot.style.backgroundImage = `url('${blockIcons[item.type]}')`; if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`; }
      attachSlotEvents(slot, tableCraftingGrid, i, `table_craft_${i}`);
      craftGridEl.appendChild(slot);
    }
  }

  if (craftResultEl) {
    craftResultEl.innerHTML = '';
    if (tableCraftingResult) {
      craftResultEl.style.backgroundImage = `url('${blockIcons[tableCraftingResult.type]}')`;
      if (tableCraftingResult.count > 1) craftResultEl.innerHTML = `<span class="item-count">${tableCraftingResult.count}</span>`;
      craftResultEl.onmousedown = (e) => {
        if (e.button !== 0) return;
        const maxStack = unstackableItems.has(tableCraftingResult.type) ? 1 : 64;
        if (!heldItem) heldItem = { ...tableCraftingResult };
        else if (heldItem.type === tableCraftingResult.type && heldItem.count + tableCraftingResult.count <= maxStack) heldItem.count += tableCraftingResult.count;
        else return;
        consumeOneFromEachNonEmpty(tableCraftingGrid);
        refreshInventoryState();
      };
    } else { craftResultEl.style.backgroundImage = 'none'; craftResultEl.onmousedown = null; }
  }

  for (let i = 9; i < 36; i++) {
    const slot = document.createElement('div'); slot.className = 'inv-slot';
    const item = playerInventory[i];
    if (item) { slot.style.backgroundImage = `url('${blockIcons[item.type]}')`; if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`; }
    attachSlotEvents(slot, playerInventory, i, `table_inv_${i}`);
    mainGrid.appendChild(slot);
  }

  for (let i = 0; i < 9; i++) {
    const slot = document.createElement('div'); slot.className = 'inv-slot';
    const item = playerInventory[i];
    if (item) { slot.style.backgroundImage = `url('${blockIcons[item.type]}')`; if (item.count > 1) slot.innerHTML = `<span class="item-count">${item.count}</span>`; }
    attachSlotEvents(slot, playerInventory, i, `table_hotbar_${i}`);
    invHotbar.appendChild(slot);
  }
}

let raycaster = new THREE.Raycaster();
let isMining = false, mineProgress = 0, targetedBlock = null, breakOverlayMesh = null;
const textureLoader = new THREE.TextureLoader();
textureLoader.crossOrigin = 'anonymous';

function loadTexture(url) {
  const texture = textureLoader.load(url);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  return texture;
}

const destroyTextures = [];
for (let i = 0; i <= 8; i++) {
  const t = loadTexture(`${ASSET_BASE}/block/destroy_stage_${i}.png`);
  t.transparent = true; destroyTextures.push(t);
}

const waterCanvas = document.createElement('canvas');
waterCanvas.width = 16;
waterCanvas.height = 16;
const waterCtx = waterCanvas.getContext('2d');

const waterTexture = new THREE.CanvasTexture(waterCanvas);
waterTexture.magFilter = THREE.NearestFilter;
waterTexture.minFilter = THREE.NearestFilter;
waterTexture.wrapS = THREE.RepeatWrapping;
waterTexture.wrapT = THREE.RepeatWrapping;

let waterSheetImg = null;
let waterTotalFrames = 1;
let waterCurrentFrame = 0;

function drawWaterFrame(frameIdx) {
  if (!waterSheetImg) return;
  const size = waterSheetImg.width || 16;
  waterCanvas.width = size;
  waterCanvas.height = size;
  waterCtx.clearRect(0, 0, size, size);
  waterCtx.drawImage(waterSheetImg, 0, frameIdx * size, size, size, 0, 0, size, size);
  waterTexture.needsUpdate = true;
}

(function loadOfficialWaterSpritesheet() {
  const urls = [
    'https://assets.mcasset.cloud/1.20.4/assets/minecraft/textures/block/water_still.png',
    'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/water_still.png'
  ];

  function tryLoad(idx) {
    if (idx >= urls.length) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      waterSheetImg = img;
      waterTotalFrames = Math.max(1, Math.floor(img.height / img.width));
      waterCurrentFrame = 0;
      drawWaterFrame(0);
    };
    img.onerror = () => tryLoad(idx + 1);
    img.src = urls[idx];
  }
  tryLoad(0);
})();

let waterAnimTimer = 0;
function updateWaterTextureAnimation(delta) {
  if (!waterSheetImg || waterTotalFrames <= 1) return;
  waterAnimTimer += delta;
  if (waterAnimTimer >= 0.12) {
    waterAnimTimer = 0;
    waterCurrentFrame = (waterCurrentFrame + 1) % waterTotalFrames;
    drawWaterFrame(waterCurrentFrame);
  }
}

const textures = {
  grassTop: loadTexture(`${ASSET_BASE}/block/grass_block_top.png`),
  grassSide: loadTexture(`${ASSET_BASE}/block/grass_block_side.png`),
  dirt: loadTexture(`${ASSET_BASE}/block/dirt.png`),
  stone: loadTexture(`${ASSET_BASE}/block/stone.png`),
  sand: loadTexture(`https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/sand.png`),
  cactusSide: loadTexture(`https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/cactus_side.png`),
  cactusTop: loadTexture(`https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/cactus_top.png`),
  cactusBottom: loadTexture(`https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/cactus_bottom.png`),
  water: waterTexture,
  cobblestone: loadTexture(`https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/block/cobblestone.png`),
  oakLog: loadTexture(`${ASSET_BASE}/block/oak_log.png`),
  oakLogTop: loadTexture(`${ASSET_BASE}/block/oak_log_top.png`),
  oakPlanks: loadTexture(`${ASSET_BASE}/block/oak_planks.png`),
  craftingTop: loadTexture(`${ASSET_BASE}/block/crafting_table_top.png`),
  craftingSide: loadTexture(`${ASSET_BASE}/block/crafting_table_side.png`),
  craftingFront: loadTexture(`${ASSET_BASE}/block/crafting_table_front.png`),
  furnaceFront: loadTexture(`${ORE_BASE}/furnace_front.png`),
  furnaceSide: loadTexture(`${ORE_BASE}/furnace_side.png`),
  furnaceTop: loadTexture(`${ORE_BASE}/furnace_top.png`),
  torch: loadTexture(`${ORE_BASE}/torch.png`),
  oakLeaves: loadTexture(`${ASSET_BASE}/block/oak_leaves.png`),
  coalOre: loadTexture(`${ORE_BASE}/coal_ore.png`),
  ironOre: loadTexture(`${ORE_BASE}/iron_ore.png`),
  copperOre: loadTexture(`${ORE_BASE}/copper_ore.png`),
  goldOre: loadTexture(`${ORE_BASE}/gold_ore.png`),
  lapisOre: loadTexture(`${ORE_BASE}/lapis_ore.png`),
  emeraldOre: loadTexture(`${ORE_BASE}/emerald_ore.png`),
  redstoneOre: loadTexture(`${ORE_BASE}/redstone_ore.png`),
  diamondOre: loadTexture(`${ORE_BASE}/diamond_ore.png`),
  stick: loadTexture(`${ASSET_BASE}/item/stick.png`),
  woodenSword: loadTexture(`${ASSET_BASE}/item/wooden_sword.png`),
  woodenPickaxe: loadTexture(`${ASSET_BASE}/item/wooden_pickaxe.png`),
  stonePickaxe: loadTexture(`${ITEM_BASE}/stone_pickaxe.png`),
  goldenPickaxe: loadTexture(`${ITEM_BASE}/golden_pickaxe.png`),
  ironPickaxe: loadTexture(`${ITEM_BASE}/iron_pickaxe.png`),
  diamondPickaxe: loadTexture(`${ITEM_BASE}/diamond_pickaxe.png`),
  porkchop: loadTexture('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/porkchop.png'),
  cookedPorkchop: loadTexture('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/cooked_porkchop.png'),
  oakBoat: loadTexture('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/item/oak_boat.png'),
  oakBoatEntity: loadTexture('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/entity/boat/oak.png')
};

const itemMaterials = {
  stick: new THREE.MeshBasicMaterial({ map: textures.stick, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  torch: new THREE.MeshBasicMaterial({ map: textures.torch, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  wooden_sword: new THREE.MeshBasicMaterial({ map: textures.woodenSword, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  wooden_pickaxe: new THREE.MeshBasicMaterial({ map: textures.woodenPickaxe, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  stone_pickaxe: new THREE.MeshBasicMaterial({ map: textures.stonePickaxe, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  golden_pickaxe: new THREE.MeshBasicMaterial({ map: textures.goldenPickaxe, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  iron_pickaxe: new THREE.MeshBasicMaterial({ map: textures.ironPickaxe, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  diamond_pickaxe: new THREE.MeshBasicMaterial({ map: textures.diamondPickaxe, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  porkchop: new THREE.MeshBasicMaterial({ map: textures.porkchop, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  cooked_porkchop: new THREE.MeshBasicMaterial({ map: textures.cookedPorkchop, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
  oak_boat: new THREE.MeshBasicMaterial({ map: textures.oakBoat, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })
};

const blockMaterials = {
  grass: [
    new THREE.MeshLambertMaterial({ map: textures.grassSide }), new THREE.MeshLambertMaterial({ map: textures.grassSide }),
    new THREE.MeshLambertMaterial({ map: textures.grassTop, color: 0x79c05a }), new THREE.MeshLambertMaterial({ map: textures.dirt }),
    new THREE.MeshLambertMaterial({ map: textures.grassSide }), new THREE.MeshLambertMaterial({ map: textures.grassSide })
  ],
  sand: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.sand })),
  cactus: [
    new THREE.MeshLambertMaterial({ map: textures.cactusSide }), new THREE.MeshLambertMaterial({ map: textures.cactusSide }),
    new THREE.MeshLambertMaterial({ map: textures.cactusTop }), new THREE.MeshLambertMaterial({ map: textures.cactusBottom }),
    new THREE.MeshLambertMaterial({ map: textures.cactusSide }), new THREE.MeshLambertMaterial({ map: textures.cactusSide })
  ],
  water: Array(6).fill(new THREE.MeshLambertMaterial({ map: waterTexture, color: 0x3f76e4, transparent: true, opacity: 0.82, depthWrite: false })),
  dirt: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.dirt })),
  stone: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.stone })),
  cobblestone: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.cobblestone })),
  coal_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.coalOre })),
  iron_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.ironOre })),
  copper_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.copperOre })),
  gold_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.goldOre })),
  lapis_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.lapisOre })),
  emerald_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.emeraldOre })),
  redstone_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.redstoneOre })),
  diamond_ore: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.diamondOre })),
  wood: [
    new THREE.MeshLambertMaterial({ map: textures.oakLog }), new THREE.MeshLambertMaterial({ map: textures.oakLog }),
    new THREE.MeshLambertMaterial({ map: textures.oakLogTop }), new THREE.MeshLambertMaterial({ map: textures.oakLogTop }),
    new THREE.MeshLambertMaterial({ map: textures.oakLog }), new THREE.MeshLambertMaterial({ map: textures.oakLog })
  ],
  planks: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.oakPlanks })),
  crafting_table: [
    new THREE.MeshLambertMaterial({ map: textures.craftingSide }), new THREE.MeshLambertMaterial({ map: textures.craftingSide }),
    new THREE.MeshLambertMaterial({ map: textures.craftingTop }), new THREE.MeshLambertMaterial({ map: textures.oakPlanks }),
    new THREE.MeshLambertMaterial({ map: textures.craftingFront }), new THREE.MeshLambertMaterial({ map: textures.craftingSide })
  ],
  furnace: [
    new THREE.MeshLambertMaterial({ map: textures.furnaceSide }), new THREE.MeshLambertMaterial({ map: textures.furnaceSide }),
    new THREE.MeshLambertMaterial({ map: textures.furnaceTop }), new THREE.MeshLambertMaterial({ map: textures.furnaceTop }),
    new THREE.MeshLambertMaterial({ map: textures.furnaceFront }), new THREE.MeshLambertMaterial({ map: textures.furnaceSide })
  ],
  leaf: Array(6).fill(new THREE.MeshLambertMaterial({ map: textures.oakLeaves, color: 0x558033, transparent: true, alphaTest: 0.5 }))
};

function getBlockKey(x, y, z) { return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`; }

function applyMinecraftBoxUV(geometry, u, v, w, h, d, texW = 64, texH = 64) {
  const uvAttr = geometry.attributes.uv;
  const faces = [
    [u + d + w, v + d, u + d + w + d, v + d + h],
    [u, v + d, u + d, v + d + h],
    [u + d, v, u + d + w, v + d],
    [u + d + w, v, u + d + w + w, v + d],
    [u + d, v + d, u + d + w, v + d + h],
    [u + d + w + d, v + d, u + d + w + d + w, v + d + h]
  ];

  for (let i = 0; i < 6; i++) {
    const [x1, y1, x2, y2] = faces[i];
    const u1 = x1 / texW;
    const u2 = x2 / texW;
    const v1 = 1 - (y2 / texH);
    const v2 = 1 - (y1 / texH);

    const idx = i * 4;
    uvAttr.setXY(idx, u1, v2);
    uvAttr.setXY(idx + 1, u2, v2);
    uvAttr.setXY(idx + 2, u1, v1);
    uvAttr.setXY(idx + 3, u2, v1);
  }
  uvAttr.needsUpdate = true;
}

function createSteveModel() {
  const steveGroup = new THREE.Group();

  const skinTex = loadTexture(getActiveSkinUrl());
  skinTex.magFilter = THREE.NearestFilter;
  skinTex.minFilter = THREE.NearestFilter;

  const playerMat = new THREE.MeshLambertMaterial({ map: skinTex, transparent: true, alphaTest: 0.5 });
  const overlayMat = new THREE.MeshLambertMaterial({
    map: skinTex,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const leftLegGeo = new THREE.BoxGeometry(0.24, 0.75, 0.25);
  applyMinecraftBoxUV(leftLegGeo, 16, 48, 4, 12, 4, 64, 64);
  leftLegGeo.translate(0, -0.375, 0);
  const leftLeg = new THREE.Mesh(leftLegGeo, playerMat);
  leftLeg.position.set(-0.125, 0.75, 0);

  const leftPantGeo = new THREE.BoxGeometry(0.28, 0.79, 0.29);
  applyMinecraftBoxUV(leftPantGeo, 0, 48, 4, 12, 4, 64, 64);
  leftPantGeo.translate(0, -0.375, 0);
  leftLeg.add(new THREE.Mesh(leftPantGeo, overlayMat));
  steveGroup.add(leftLeg);

  const rightLegGeo = new THREE.BoxGeometry(0.24, 0.75, 0.25);
  applyMinecraftBoxUV(rightLegGeo, 0, 16, 4, 12, 4, 64, 64);
  rightLegGeo.translate(0, -0.375, 0);
  const rightLeg = new THREE.Mesh(rightLegGeo, playerMat);
  rightLeg.position.set(0.125, 0.75, 0);

  const rightPantGeo = new THREE.BoxGeometry(0.28, 0.79, 0.29);
  applyMinecraftBoxUV(rightPantGeo, 0, 32, 4, 12, 4, 64, 64);
  rightPantGeo.translate(0, -0.375, 0);
  rightLeg.add(new THREE.Mesh(rightPantGeo, overlayMat));
  steveGroup.add(rightLeg);

  const bodyGeo = new THREE.BoxGeometry(0.5, 0.75, 0.25);
  applyMinecraftBoxUV(bodyGeo, 16, 16, 8, 12, 4, 64, 64);
  bodyGeo.translate(0, 0.375, 0);
  const body = new THREE.Mesh(bodyGeo, playerMat);
  body.position.y = 0.75;

  const jacketGeo = new THREE.BoxGeometry(0.54, 0.79, 0.29);
  applyMinecraftBoxUV(jacketGeo, 16, 32, 8, 12, 4, 64, 64);
  jacketGeo.translate(0, 0.375, 0);
  body.add(new THREE.Mesh(jacketGeo, overlayMat));
  steveGroup.add(body);

  const leftArmGeo = new THREE.BoxGeometry(0.25, 0.75, 0.25);
  applyMinecraftBoxUV(leftArmGeo, 32, 48, 4, 12, 4, 64, 64);
  leftArmGeo.translate(0, -0.375, 0);
  const leftArm = new THREE.Mesh(leftArmGeo, playerMat);
  leftArm.position.set(-0.375, 1.5, 0);

  const leftSleeveGeo = new THREE.BoxGeometry(0.29, 0.79, 0.29);
  applyMinecraftBoxUV(leftSleeveGeo, 48, 48, 4, 12, 4, 64, 64);
  leftSleeveGeo.translate(0, -0.375, 0);
  leftArm.add(new THREE.Mesh(leftSleeveGeo, overlayMat));
  steveGroup.add(leftArm);

  const rightArmGeo = new THREE.BoxGeometry(0.25, 0.75, 0.25);
  applyMinecraftBoxUV(rightArmGeo, 40, 16, 4, 12, 4, 64, 64);
  rightArmGeo.translate(0, -0.375, 0);
  const rightArm = new THREE.Mesh(rightArmGeo, playerMat);
  rightArm.position.set(0.375, 1.5, 0);

  const rightSleeveGeo = new THREE.BoxGeometry(0.29, 0.79, 0.29);
  applyMinecraftBoxUV(rightSleeveGeo, 40, 32, 4, 12, 4, 64, 64);
  rightSleeveGeo.translate(0, -0.375, 0);
  rightArm.add(new THREE.Mesh(rightSleeveGeo, overlayMat));
  steveGroup.add(rightArm);

  const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  applyMinecraftBoxUV(headGeo, 0, 0, 8, 8, 8, 64, 64);
  headGeo.translate(0, 0.25, 0);
  const head = new THREE.Mesh(headGeo, playerMat);
  head.position.y = 1.5;

  const hatGeo = new THREE.BoxGeometry(0.56, 0.56, 0.56);
  applyMinecraftBoxUV(hatGeo, 32, 0, 8, 8, 8, 64, 64);
  hatGeo.translate(0, 0.25, 0);
  head.add(new THREE.Mesh(hatGeo, overlayMat));
  steveGroup.add(head);

  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.5, -0.14);
  capePivot.rotation.x = 0.18;

  const capeGeo = new THREE.BoxGeometry(0.625, 1.0, 0.0625);
  applyMinecraftBoxUV(capeGeo, 0, 0, 10, 16, 1, 64, 32);
  capeGeo.translate(0, -0.5, -0.03125);

  const capeMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide
  });

  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capePivot.add(capeMesh);
  capePivot.visible = false;
  steveGroup.add(capePivot);

  steveGroup.rotation.y = Math.PI;
  steveGroup.userData = { leftArm, rightArm, leftLeg, rightLeg, capePivot, capeMesh };
  applyCapeToModel(steveGroup);
  return steveGroup;
}

const pigTexture = loadTexture('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/entity/pig/pig.png');
const pigSounds = [
  new Audio('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/mob/pig/say1.ogg'),
  new Audio('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/mob/pig/say2.ogg'),
  new Audio('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/mob/pig/say3.ogg')
];
const pigDeathSound = new Audio('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/sounds/mob/pig/death.ogg');

pigSounds.forEach(s => {
  s.volume = 0.5;
  s.crossOrigin = "anonymous";
  s.preload = "auto";
});

pigDeathSound.volume = 0.75;
pigDeathSound.crossOrigin = "anonymous";
pigDeathSound.preload = "auto";

function playPigSound() {
  const baseSound = pigSounds[Math.floor(Math.random() * pigSounds.length)];
  const instance = baseSound.cloneNode();
  instance.volume = 0.5;
  instance.play().catch(() => {});
}

function playPigDeathSound() {
  const instance = pigDeathSound.cloneNode();
  instance.volume = 0.75;
  instance.play().catch((err) => {
    console.warn("Falha ao tocar som de morte do porco:", err);
  });
}

let pigs = [];
let boats = [];
let mountedBoat = null;

function createBoatModel() {
  const boatGroup = new THREE.Group();
  const innerModel = new THREE.Group();

  const boatTex = textures.oakBoatEntity;
  boatTex.magFilter = THREE.NearestFilter;
  boatTex.minFilter = THREE.NearestFilter;

  const boatMat = new THREE.MeshLambertMaterial({
    map: boatTex,
    transparent: true,
    alphaTest: 0.1
  });
  const px = 1 / 16;

  // Base / Fundo do casco (u=0, v=0 | w=28, h=16, d=3)
  const bottomGeo = new THREE.BoxGeometry(28 * px, 3 * px, 16 * px);
  applyMinecraftBoxUV(bottomGeo, 0, 0, 28, 3, 16, 128, 64);
  const bottom = new THREE.Mesh(bottomGeo, boatMat);
  bottom.position.set(0, 1.5 * px, 0);
  innerModel.add(bottom);

  // Parede lateral esquerda (u=0, v=27 | w=28, h=6, d=2)
  const leftSideGeo = new THREE.BoxGeometry(28 * px, 6 * px, 2 * px);
  applyMinecraftBoxUV(leftSideGeo, 0, 27, 28, 6, 2, 128, 64);
  const leftSide = new THREE.Mesh(leftSideGeo, boatMat);
  leftSide.position.set(0, 6 * px, -8 * px);
  innerModel.add(leftSide);

  // Parede lateral direita (u=0, v=35 | w=28, h=6, d=2)
  const rightSideGeo = new THREE.BoxGeometry(28 * px, 6 * px, 2 * px);
  applyMinecraftBoxUV(rightSideGeo, 0, 35, 28, 6, 2, 128, 64);
  const rightSide = new THREE.Mesh(rightSideGeo, boatMat);
  rightSide.position.set(0, 6 * px, 8 * px);
  innerModel.add(rightSide);

  // Proa (frente) (u=0, v=19 | w=2, h=6, d=16)
  const frontGeo = new THREE.BoxGeometry(2 * px, 6 * px, 16 * px);
  applyMinecraftBoxUV(frontGeo, 0, 19, 2, 6, 16, 128, 64);
  const front = new THREE.Mesh(frontGeo, boatMat);
  front.position.set(-14 * px, 6 * px, 0);
  innerModel.add(front);

  // Popa (trás) (u=0, v=43 | w=2, h=6, d=16)
  const backGeo = new THREE.BoxGeometry(2 * px, 6 * px, 16 * px);
  applyMinecraftBoxUV(backGeo, 0, 43, 2, 6, 16, 128, 64);
  const back = new THREE.Mesh(backGeo, boatMat);
  back.position.set(14 * px, 6 * px, 0);
  innerModel.add(back);

  // Remos
  const oarHandleGeo = new THREE.BoxGeometry(18 * px, 2 * px, 2 * px);
  applyMinecraftBoxUV(oarHandleGeo, 62, 0, 18, 2, 2, 128, 64);

  const oarBladeGeo = new THREE.BoxGeometry(8 * px, 4 * px, 1 * px);
  applyMinecraftBoxUV(oarBladeGeo, 62, 6, 8, 4, 1, 128, 64);

  function buildOar() {
    const oarPivot = new THREE.Group();
    const handle = new THREE.Mesh(oarHandleGeo, boatMat);
    oarPivot.add(handle);

    const blade = new THREE.Mesh(oarBladeGeo, boatMat);
    blade.position.set(10 * px, 0, 0);
    oarPivot.add(blade);
    return oarPivot;
  }

  const leftOar = buildOar();
  leftOar.position.set(0, 9 * px, -11 * px);
  leftOar.rotation.y = Math.PI / 2 - 0.35;
  innerModel.add(leftOar);

  const rightOar = buildOar();
  rightOar.position.set(0, 9 * px, 11 * px);
  rightOar.rotation.y = -Math.PI / 2 + 0.35;
  innerModel.add(rightOar);

  // Mantém a frente do modelo 3D alinhada com o eixo -Z do boatGroup
  innerModel.rotation.y = Math.PI / 2;
  boatGroup.add(innerModel);

  boatGroup.userData = {
    velocity: new THREE.Vector3(),
    leftOar,
    rightOar,
    oarTime: 0
  };
  return boatGroup;
}

function tryPlaceOrMountBoat() {
  if (mountedBoat) {
    mountedBoat = null;
    playerPosition.y += 0.6;
    return true;
  }

  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

  for (let i = 0; i < boats.length; i++) {
    const b = boats[i];
    const box = new THREE.Box3().setFromObject(b);
    const hitPt = new THREE.Vector3();
    if (raycaster.ray.intersectBox(box, hitPt) && camera.position.distanceTo(hitPt) < 4.5) {
      mountedBoat = b;
      return true;
    }
  }

  const currentSlotItem = playerInventory[activeHotbarSlot];
  if (!currentSlotItem || currentSlotItem.type !== 'oak_boat') return false;

  const meshes = [];
  loadedChunks.forEach(chunk => chunk.traverse(child => { if (child.isInstancedMesh) meshes.push(child); }));
  const intersects = raycaster.intersectObjects(meshes);

  if (intersects.length > 0 && intersects[0].distance < 5) {
    const pt = intersects[0].point;
    const boat = createBoatModel();
    boat.position.set(pt.x, Math.floor(pt.y) + 0.9, pt.z);
    boat.rotation.y = euler.y;
    scene.add(boat);
    boats.push(boat);

    currentSlotItem.count -= 1;
    if (currentSlotItem.count <= 0) playerInventory[activeHotbarSlot] = null;
    renderHotbarItems();
    triggerHandSwing();
    return true;
  }
  return false;
}

function updateBoats(delta) {
  for (let i = 0; i < boats.length; i++) {
    const boat = boats[i];
    const data = boat.userData;
    const inWater = isWaterBlock(boat.position.x, boat.position.y - 0.15, boat.position.z);

    if (mountedBoat === boat) {
      if (moveState.left) boat.rotation.y += 2.2 * delta;
      if (moveState.right) boat.rotation.y -= 2.2 * delta;

      const forwardSpeed = inWater ? 8.0 : 2.5;
      let moveInput = 0;
      if (moveState.forward) moveInput += 1;
      if (moveState.backward) moveInput -= 0.6;

      if (moveInput !== 0) {
        const dirX = -Math.sin(boat.rotation.y) * moveInput * forwardSpeed;
        const dirZ = -Math.cos(boat.rotation.y) * moveInput * forwardSpeed;
        const nextX = boat.position.x + dirX * delta;
        const nextZ = boat.position.z + dirZ * delta;
        if (!isSolidBlock(nextX, boat.position.y + 0.3, boat.position.z)) boat.position.x = nextX;
        if (!isSolidBlock(boat.position.x, boat.position.y + 0.3, nextZ)) boat.position.z = nextZ;

        data.oarTime += delta * 10;
        const swing = Math.sin(data.oarTime) * 0.45;
        data.leftOar.rotation.y = (Math.PI / 2 - 0.35) + swing;
        data.rightOar.rotation.y = (-Math.PI / 2 + 0.35) - swing;
      }

      if (inWater) {
        const targetY = Math.floor(boat.position.y) + 0.82;
        boat.position.y = THREE.MathUtils.lerp(boat.position.y, targetY, delta * 6);
      } else if (!isSolidBlock(boat.position.x, boat.position.y - 0.1, boat.position.z)) {
        boat.position.y -= 10 * delta;
      }

      playerPosition.set(boat.position.x, boat.position.y + PLAYER_HEIGHT - 0.1, boat.position.z);
      playerVelocityY = 0;
    } else {
      if (inWater) {
        const targetY = Math.floor(boat.position.y) + 0.82;
        boat.position.y = THREE.MathUtils.lerp(boat.position.y, targetY, delta * 4);
      } else if (!isSolidBlock(boat.position.x, boat.position.y - 0.1, boat.position.z)) {
        boat.position.y -= 10 * delta;
      }
    }
  }
}

function createPigModel() {
  const pigGroup = new THREE.Group();
  const pigMat = new THREE.MeshLambertMaterial({ map: pigTexture });
  const scale = 1 / 16;

  const bodyRawGeo = new THREE.BoxGeometry(10 * scale, 16 * scale, 8 * scale);
  applyMinecraftBoxUV(bodyRawGeo, 28, 8, 10, 16, 8, 64, 32);
  bodyRawGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyRawGeo, pigMat);
  body.position.set(0, 10 * scale, 0);
  pigGroup.add(body);

  const headGeo = new THREE.BoxGeometry(8 * scale, 8 * scale, 8 * scale);
  applyMinecraftBoxUV(headGeo, 0, 0, 8, 8, 8, 64, 32);
  const head = new THREE.Mesh(headGeo, pigMat);
  head.position.set(0, 12 * scale, 10 * scale);
  pigGroup.add(head);

  const snoutGeo = new THREE.BoxGeometry(4 * scale, 3 * scale, 1 * scale);
  applyMinecraftBoxUV(snoutGeo, 16, 16, 4, 3, 1, 64, 32);
  const snout = new THREE.Mesh(snoutGeo, pigMat);
  snout.position.set(0, 10.5 * scale, 14.5 * scale);
  pigGroup.add(snout);

  const legPositions = [
    [-3 * scale, 6 * scale, 5 * scale],
    [3 * scale, 6 * scale, 5 * scale],
    [-3 * scale, 6 * scale, -7 * scale],
    [3 * scale, 6 * scale, -7 * scale]
  ];

  const legs = legPositions.map(([lx, ly, lz]) => {
    const legGeo = new THREE.BoxGeometry(4 * scale, 6 * scale, 4 * scale);
    applyMinecraftBoxUV(legGeo, 0, 16, 4, 6, 4, 64, 32);
    legGeo.translate(0, -3 * scale, 0);
    const leg = new THREE.Mesh(legGeo, pigMat);
    leg.position.set(lx, ly, lz);
    pigGroup.add(leg);
    return leg;
  });

  const materials = [pigMat];

  pigGroup.userData = {
    legs,
    materials,
    health: 10,
    maxHealth: 10,
    hurtTimer: 0,
    isDead: false,
    deathTimer: 0,
    walkTime: Math.random() * 10,
    moveTimer: Math.random() * 3,
    soundTimer: 2 + Math.random() * 5,
    targetAngle: Math.random() * Math.PI * 2,
    isMoving: true,
    knockbackVelocity: new THREE.Vector3(),
    isFleeing: false,
    fleeTimer: 0
  };

  return pigGroup;
}

function trySpawnPigPack(centerX, centerZ) {
  if (pigs.length >= MAX_PIGS) return;

  const angle = Math.random() * Math.PI * 2;
  const dist = 10 + Math.random() * 18;
  const baseX = Math.floor(centerX + Math.cos(angle) * dist);
  const baseZ = Math.floor(centerZ + Math.sin(angle) * dist);

  if (isDesertBiome(baseX, baseZ)) return;

  const packSize = Math.min(MAX_PIGS - pigs.length, 1 + Math.floor(Math.random() * 4));

  for (let i = 0; i < packSize; i++) {
    const spawnX = baseX + Math.floor((Math.random() - 0.5) * 6);
    const spawnZ = baseZ + Math.floor((Math.random() - 0.5) * 6);
    const surfaceY = getTerrainHeight(spawnX, spawnZ);
    const surfaceKey = getBlockKey(spawnX, surfaceY, spawnZ);
    const aboveKey = getBlockKey(spawnX, surfaceY + 1, spawnZ);

    if (!isDesertBiome(spawnX, spawnZ) &&
        blockTypesMap.get(surfaceKey) === 'grass' &&
        !worldBlocks.has(aboveKey)) {
      const pig = createPigModel();
      pig.position.set(spawnX + 0.5, surfaceY + 1, spawnZ + 0.5);
      scene.add(pig);
      pigs.push(pig);
    }
  }
}

function spawnInitialMobs() {
  pigs.forEach(p => scene.remove(p));
  pigs = [];
  for (let attempt = 0; attempt < 20 && pigs.length < 6; attempt++) {
    trySpawnPigPack(playerPosition.x, playerPosition.z);
  }
}

function updatePigs(delta) {
  for (let i = pigs.length - 1; i >= 0; i--) {
    const pig = pigs[i];
    const data = pig.userData;

    if (data.isDead) {
      data.deathTimer += delta;
      pig.rotation.z = THREE.MathUtils.lerp(pig.rotation.z, Math.PI / 2, delta * 8);
      pig.position.y -= delta * 1.5;
      if (data.deathTimer >= 1.0) {
        scene.remove(pig);
        pigs.splice(i, 1);
      }
      continue;
    }

    if (data.hurtTimer > 0) {
      data.hurtTimer -= delta;
      data.materials.forEach(mat => mat.color.setHex(0xff5555));
      if (data.hurtTimer <= 0) {
        data.materials.forEach(mat => mat.color.setHex(0xffffff));
      }
    }

    if (data.knockbackVelocity && data.knockbackVelocity.lengthSq() > 0.01) {
      pig.position.addScaledVector(data.knockbackVelocity, delta);
      data.knockbackVelocity.multiplyScalar(Math.max(0, 1 - delta * 8));
    }

    if (data.fleeTimer > 0) {
      data.fleeTimer -= delta;
      if (data.fleeTimer <= 0) data.isFleeing = false;
    }

    data.moveTimer -= delta;
    data.soundTimer -= delta;

    if (data.soundTimer <= 0) {
      if (pig.position.distanceTo(playerPosition) < 15) {
        playPigSound();
      }
      data.soundTimer = 5 + Math.random() * 10;
    }

    if (data.moveTimer <= 0 && !data.isFleeing) {
      data.isMoving = Math.random() > 0.35;
      data.targetAngle = Math.random() * Math.PI * 2;
      data.moveTimer = 1.5 + Math.random() * 3.0;
    }

    let currentSpeed = 1.4;
    if (data.isFleeing) {
      const escapeDir = new THREE.Vector3().subVectors(pig.position, playerPosition);
      escapeDir.y = 0;
      escapeDir.normalize();
      data.targetAngle = Math.atan2(escapeDir.x, escapeDir.z);
      currentSpeed = 3.2;
      data.isMoving = true;
    }

    if (data.isMoving) {
      let diff = data.targetAngle - pig.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      pig.rotation.y += diff * Math.min(1, delta * 6);

      const speed = currentSpeed * delta;
      const nextX = pig.position.x + Math.sin(pig.rotation.y) * speed;
      const nextZ = pig.position.z + Math.cos(pig.rotation.y) * speed;

      const currentGround = getTerrainHeight(pig.position.x, pig.position.z) + 1;
      const nextGround = getTerrainHeight(nextX, nextZ) + 1;

      if (Math.abs(nextGround - currentGround) <= 1.1) {
        pig.position.x = nextX;
        pig.position.z = nextZ;
        pig.position.y = THREE.MathUtils.lerp(pig.position.y, nextGround, 0.3);
      } else {
        data.targetAngle += Math.PI * 0.7;
      }

      data.walkTime += delta * (data.isFleeing ? 20 : 10);
      const swing = Math.sin(data.walkTime) * (data.isFleeing ? 0.8 : 0.5);
      data.legs[0].rotation.x = swing;
      data.legs[1].rotation.x = -swing;
      data.legs[2].rotation.x = -swing;
      data.legs[3].rotation.x = swing;
    } else {
      data.legs.forEach(leg => {
        leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0, 0.2);
      });
    }
  }
}

function updateHitboxes() {
  hitboxesGroup.clear();
  if (!showHitboxes) return;

  pigs.forEach(pig => {
    if (pig.userData.isDead) return;
    const box = new THREE.Box3().setFromObject(pig);
    const helper = new THREE.Box3Helper(box, 0xffffff);
    hitboxesGroup.add(helper);

    const center = new THREE.Vector3();
    box.getCenter(center);
    const eyeLevel = center.y + 0.1;

    const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), pig.rotation.y);
    const eyePos = new THREE.Vector3(center.x, eyeLevel, center.z);
    const lookAtEnd = eyePos.clone().addScaledVector(dir, 0.8);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([eyePos, lookAtEnd]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x0000ff });
    const lookLine = new THREE.Line(lineGeo, lineMat);
    hitboxesGroup.add(lookLine);
  });
}

let handGroup = null, handArmMesh = null, handBlockMesh = null, handToolMesh = null, handSwingTime = 0, isSwingingHand = false;

function createFirstPersonHand() {
  const group = new THREE.Group();

  const skinTex = loadTexture(getActiveSkinUrl());
  skinTex.magFilter = THREE.NearestFilter;
  skinTex.minFilter = THREE.NearestFilter;

  const armGeo = new THREE.BoxGeometry(0.28, 0.28, 0.85);
  applyMinecraftBoxUV(armGeo, 40, 16, 4, 12, 4, 64, 64);
  const skinMat = new THREE.MeshLambertMaterial({ map: skinTex, transparent: true, alphaTest: 0.5 });
  handArmMesh = new THREE.Mesh(armGeo, skinMat);

  const sleeveGeo = new THREE.BoxGeometry(0.31, 0.31, 0.88);
  applyMinecraftBoxUV(sleeveGeo, 40, 32, 4, 12, 4, 64, 64);
  const sleeveMat = new THREE.MeshLambertMaterial({
    map: skinTex,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  handArmMesh.add(new THREE.Mesh(sleeveGeo, sleeveMat));

  handArmMesh.position.set(0.48, -0.38, -0.55); handArmMesh.rotation.set(0.35, -0.45, 0.25);
  group.add(handArmMesh);

  const blockGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34);
  handBlockMesh = new THREE.Mesh(blockGeo, blockMaterials.dirt);
  handBlockMesh.position.set(0.45, -0.32, -0.62); handBlockMesh.rotation.set(0.2, -0.6, 0.1);
  handBlockMesh.visible = false; group.add(handBlockMesh);

  handToolMesh = new THREE.Group();
  const layersCount = 3, thickness = 0.015;
  for (let i = 0; i < layersCount; i++) {
    const toolGeo = new THREE.PlaneGeometry(0.65, 0.65); toolGeo.rotateZ(Math.PI / 4);
    const layerMesh = new THREE.Mesh(toolGeo, itemMaterials.wooden_sword);
    layerMesh.position.z = (i - (layersCount - 1) / 2) * thickness;
    handToolMesh.add(layerMesh);
  }
  handToolMesh.position.set(0.42, -0.26, -0.58); handToolMesh.rotation.set(0.15, -0.35, 0.0);
  handToolMesh.visible = false; group.add(handToolMesh);

  return group;
}

function triggerHandSwing() { isSwingingHand = true; handSwingTime = 0; }

function updateFirstPersonHand(delta) {
  if (!handGroup) return;
  handGroup.visible = (cameraMode === 0 && !isPlayerDead);
  if (!handGroup.visible) return;

  if (selectedBlockType && itemMaterials[selectedBlockType]) {
    handArmMesh.visible = false; handBlockMesh.visible = false; handToolMesh.visible = true;
    handToolMesh.children.forEach(layer => { layer.material = itemMaterials[selectedBlockType]; });
  } else if (selectedBlockType && blockMaterials[selectedBlockType]) {
    handArmMesh.visible = false; handToolMesh.visible = false; handBlockMesh.visible = true;
    handBlockMesh.material = blockMaterials[selectedBlockType];
  } else {
    handArmMesh.visible = true; handBlockMesh.visible = false; handToolMesh.visible = false;
  }

  const isMoving = (moveState.forward || moveState.backward || moveState.left || moveState.right) && isGrounded;
  const bobX = isMoving ? Math.cos(walkTime) * 0.025 : 0;
  const bobY = isMoving ? Math.abs(Math.sin(walkTime)) * 0.025 : 0;

  let swingRotX = 0, swingRotY = 0, swingRotZ = 0, swingPosZ = 0;
  if (isMining || isSwingingHand) {
    handSwingTime += delta * 14;
    const swing = Math.sin(handSwingTime);
    swingRotX = -Math.abs(swing) * 0.65; swingRotY = swing * 0.35;
    swingRotZ = Math.abs(swing) * 0.45; swingPosZ = -Math.abs(swing) * 0.12;
    if (handSwingTime >= Math.PI) { isSwingingHand = false; handSwingTime = 0; }
  }

  handArmMesh.position.set(0.48 + bobX, -0.38 - bobY, -0.55 + swingPosZ);
  handArmMesh.rotation.set(0.35 + swingRotX, -0.45 + swingRotY, 0.25);
  handBlockMesh.position.set(0.45 + bobX, -0.32 - bobY, -0.62 + swingPosZ);
  handBlockMesh.rotation.set(0.2 + swingRotX * 0.8, -0.6 + swingRotY, 0.1);
  handToolMesh.position.set(0.42 + bobX, -0.26 - bobY, -0.58 + swingPosZ);
  handToolMesh.rotation.set(0.15 + swingRotX * 0.9, -0.35 + swingRotY, 0.0 + swingRotZ);
}

function takeScreenshot() {
  if (!renderer || !scene || !camera) return;
  renderer.render(scene, camera);
  const dataURL = renderer.domElement.toDataURL('image/png');
  const now = new Date();
  const filename = `screenshot_${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}.png`;
  const link = document.createElement('a'); link.download = filename; link.href = dataURL; link.click();
}

function updateChunkBorders() {
  chunkBordersGroup.clear();
  if (!showChunkBorders) return;
  const playerChunkX = Math.floor(playerPosition.x / CHUNK_SIZE);
  const playerChunkZ = Math.floor(playerPosition.z / CHUNK_SIZE);
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      const cx = (playerChunkX + x) * CHUNK_SIZE, cz = (playerChunkZ + z) * CHUNK_SIZE;
      const geometry = new THREE.BoxGeometry(CHUNK_SIZE, 32, CHUNK_SIZE);
      const wireframe = new THREE.WireframeGeometry(geometry);
      const line = new THREE.LineSegments(wireframe, new THREE.LineBasicMaterial({ color: 0xffff00 }));
      line.position.set(cx + CHUNK_SIZE / 2, 0, cz + CHUNK_SIZE / 2);
      chunkBordersGroup.add(line);
    }
  }
}

function findSafeLandSpawn() {
  for (let radius = 0; radius < 64; radius += 2) {
    for (let dx = -radius; dx <= radius; dx += 2) {
      for (let dz = -radius; dz <= radius; dz += 2) {
        if (!isDesertBiome(8 + dx, 8 + dz) && getTerrainHeight(8 + dx, 8 + dz) >= 16) return { x: 8 + dx, z: 8 + dz };
      }
    }
  }
  return { x: 8, z: 8 };
}

let eventsInitialized = false;

const blockFacingMap = new Map();

function getPlayerHorizontalFacing() {
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, euler.y, 0));
  if (Math.abs(dir.x) > Math.abs(dir.z)) {
    return dir.x > 0 ? 'px' : 'nx';
  } else {
    return dir.z > 0 ? 'pz' : 'nz';
  }
}

function getOrientedBlockMaterial(type, facing = 'pz') {
  if (type === 'furnace') {
    const frontMat = new THREE.MeshLambertMaterial({ map: textures.furnaceFront });
    const sideMat = new THREE.MeshLambertMaterial({ map: textures.furnaceSide });
    const topMat = new THREE.MeshLambertMaterial({ map: textures.furnaceTop });
    const mats = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];
    if (facing === 'px') mats[0] = frontMat;
    else if (facing === 'nx') mats[1] = frontMat;
    else if (facing === 'pz') mats[4] = frontMat;
    else if (facing === 'nz') mats[5] = frontMat;
    return mats;
  }
  if (type === 'crafting_table') {
    const frontMat = new THREE.MeshLambertMaterial({ map: textures.craftingFront });
    const sideMat = new THREE.MeshLambertMaterial({ map: textures.craftingSide });
    const topMat = new THREE.MeshLambertMaterial({ map: textures.craftingTop });
    const planksMat = new THREE.MeshLambertMaterial({ map: textures.oakPlanks });
    const mats = [sideMat, sideMat, topMat, planksMat, sideMat, sideMat];
    if (facing === 'px') mats[0] = frontMat;
    else if (facing === 'nx') mats[1] = frontMat;
    else if (facing === 'pz') mats[4] = frontMat;
    else if (facing === 'nz') mats[5] = frontMat;
    return mats;
  }
  return blockMaterials[type];
}

const torchMeshesMap = new Map();
const torchWallFaceMap = new Map();

function createMinecraftTorchGeometry() {
  const px = 1 / 16;
  const geo = new THREE.BoxGeometry(2 * px, 10 * px, 2 * px);
  const uv = geo.attributes.uv;

  const facesUV = [
    [7 / 16, 6 / 16, 9 / 16, 16 / 16],
    [7 / 16, 6 / 16, 9 / 16, 16 / 16],
    [7 / 16, 6 / 16, 9 / 16, 8 / 16],
    [7 / 16, 14 / 16, 9 / 16, 16 / 16],
    [7 / 16, 6 / 16, 9 / 16, 16 / 16],
    [7 / 16, 6 / 16, 9 / 16, 16 / 16]
  ];

  for (let i = 0; i < 6; i++) {
    const [u1, y1, u2, y2] = facesUV[i];
    const v1 = 1 - y2;
    const v2 = 1 - y1;
    const idx = i * 4;
    uv.setXY(idx, u1, v2);
    uv.setXY(idx + 1, u2, v2);
    uv.setXY(idx + 2, u1, v1);
    uv.setXY(idx + 3, u2, v1);
  }
  uv.needsUpdate = true;
  geo.translate(0, -0.5 + (5 * px), 0);
  return geo;
}

let sharedTorchGeometry = null;
let sharedTorchMaterial = null;

function createTorchObject3D(wallFace = 'floor') {
  if (!sharedTorchGeometry) sharedTorchGeometry = createMinecraftTorchGeometry();
  if (!sharedTorchMaterial) {
    sharedTorchMaterial = new THREE.MeshBasicMaterial({
      map: textures.torch,
      transparent: true,
      alphaTest: 0.1
    });
  }

  const mesh = new THREE.Mesh(sharedTorchGeometry, sharedTorchMaterial);
  const tilt = THREE.MathUtils.degToRad(22.5);

  if (wallFace === 'px') {
    mesh.position.set(-0.34, -0.22, 0);
    mesh.rotation.z = -tilt;
  } else if (wallFace === 'nx') {
    mesh.position.set(0.34, -0.22, 0);
    mesh.rotation.z = tilt;
  } else if (wallFace === 'pz') {
    mesh.position.set(0, -0.22, -0.34);
    mesh.rotation.x = tilt;
  } else if (wallFace === 'nz') {
    mesh.position.set(0, -0.22, 0.34);
    mesh.rotation.x = -tilt;
  }

  return mesh;
}

function addTorchVisual(bx, by, bz) {
  const key = getBlockKey(bx, by, bz);
  if (torchMeshesMap.has(key)) return;
  const wallFace = torchWallFaceMap.get(key) || 'floor';
  const group = new THREE.Group();
  group.position.set(bx, by, bz);
  group.add(createTorchObject3D(wallFace));
  if (scene) scene.add(group);
  torchMeshesMap.set(key, group);
}

function removeTorchVisual(key) {
  const obj = torchMeshesMap.get(key);
  if (obj && scene) scene.remove(obj);
  torchMeshesMap.delete(key);
  torchWallFaceMap.delete(key);
}

function clearAllTorchVisuals() {
  torchMeshesMap.forEach(obj => { if (scene) scene.remove(obj); });
  torchMeshesMap.clear();
  torchWallFaceMap.clear();
}

const caveLightCache = new Map();
let caveLightUpdateTimer = 0;
let lastCaveLightBlockKey = '';
let skyColorCache = null;
let fogColorCache = null;

const MC_LIGHT_CURVE = [
  0.16, 0.20, 0.24, 0.29, 0.34, 0.40, 0.46, 0.52,
  0.59, 0.66, 0.73, 0.80, 0.86, 0.92, 0.96, 1.00
];

function hasDirectSkyAccess(bx, by, bz) {
  for (let cy = by; cy <= 35; cy++) {
    const checkKey = getBlockKey(bx, cy, bz);
    const bType = blockTypesMap.get(checkKey);
    if (worldBlocks.has(checkKey) && bType && bType !== 'water' && bType !== 'leaf' && bType !== 'torch') {
      return false;
    }
  }
  return true;
}

function getTorchLightLevelAt(bx, by, bz) {
  let bestTorchLight = 0;
  if (torchMeshesMap.size === 0) return 0;

  for (const tKey of torchMeshesMap.keys()) {
    if (bestTorchLight >= 14) break;
    const parts = tKey.split(',');
    const tx = parseInt(parts[0], 10);
    const ty = parseInt(parts[1], 10);
    const tz = parseInt(parts[2], 10);
    const dist = Math.abs(bx - tx) + Math.abs(by - ty) + Math.abs(bz - tz);
    if (dist < 14) {
      const torchLight = 14 - dist;
      if (torchLight > bestTorchLight) {
        bestTorchLight = torchLight;
      }
    }
  }
  return bestTorchLight;
}

function getMinecraftSkyLightLevel(x, y, z) {
  const bx = Math.floor(x);
  const by = Math.floor(y);
  const bz = Math.floor(z);
  const key = `${bx},${by},${bz}`;

  if (caveLightCache.has(key)) {
    return caveLightCache.get(key);
  }

  if (hasDirectSkyAccess(bx, by, bz)) {
    if (caveLightCache.size > 16000) caveLightCache.clear();
    caveLightCache.set(key, 15);
    return 15;
  }

  let bestLight = getTorchLightLevelAt(bx, by, bz);

  const maxSearchDist = 6;
  for (let r = 1; r <= maxSearchDist; r++) {
    const possibleLight = 15 - r * 3;
    if (possibleLight <= bestLight) break;

    const offsets = [
      [r, 0, 0], [-r, 0, 0],
      [0, 0, r], [0, 0, -r],
      [r, 1, 0], [-r, 1, 0],
      [0, 1, r], [0, 1, -r],
      [r, 2, 0], [-r, 2, 0],
      [0, 2, r], [0, 2, -r]
    ];

    for (let i = 0; i < offsets.length; i++) {
      const nx = bx + offsets[i][0];
      const ny = by + offsets[i][1];
      const nz = bz + offsets[i][2];
      if (hasDirectSkyAccess(nx, ny, nz)) {
        bestLight = Math.max(bestLight, possibleLight);
        break;
      }
    }
  }

  const clamped = Math.max(0, Math.min(15, bestLight));
  if (caveLightCache.size > 16000) caveLightCache.clear();
  caveLightCache.set(key, clamped);
  return clamped;
}

function getLightLevelAt(x, y, z) {
  const level15 = getMinecraftSkyLightLevel(x, y, z);
  return MC_LIGHT_CURVE[level15];
}

const _tempShadeColor = new THREE.Color();

function applyBlockLightingToChunk(chunkGroup) {
  if (!chunkGroup) return;
  const dayPhase = getDayPhaseInfo();

  chunkGroup.traverse((child) => {
    if (!child.isInstancedMesh || !child.userData.blockPositions) return;
    if (child.userData.lightingBaked) return;

    const positions = child.userData.blockPositions;
    for (let idx = 0; idx < positions.length; idx++) {
      const pos = positions[idx];
      let maxLevel = getMinecraftSkyLightLevel(pos.x, pos.y + 1, pos.z);
      let maxTorchLevel = getTorchLightLevelAt(pos.x, pos.y + 1, pos.z);

      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let d = 0; d < 4; d++) {
        const sx = pos.x + dirs[d][0];
        const sz = pos.z + dirs[d][1];
        const tLvl = getTorchLightLevelAt(sx, pos.y, sz);
        if (tLvl > maxTorchLevel) maxTorchLevel = tLvl;

        const sKey = getBlockKey(sx, pos.y, sz);
        if (!worldBlocks.has(sKey) || blockTypesMap.get(sKey) === 'water') {
          const sideLvl = getMinecraftSkyLightLevel(sx, pos.y, sz);
          if (sideLvl > maxLevel) maxLevel = sideLvl;
        }
      }

      const skyShade = MC_LIGHT_CURVE[maxLevel] * dayPhase.skyMultiplier;
      const torchShade = maxTorchLevel > 0 ? MC_LIGHT_CURVE[maxTorchLevel] : 0;
      const effectiveShade = Math.min(1.35, Math.max(skyShade, torchShade));

      _tempShadeColor.setRGB(effectiveShade, effectiveShade, effectiveShade);
      child.setColorAt(idx, _tempShadeColor);
    }
    if (child.instanceColor) {
      child.instanceColor.needsUpdate = true;
    }
    child.userData.lightingBaked = true;
  });
}

function invalidateNearbyChunksLighting(bx, bz) {
  caveLightCache.clear();
  const minCx = Math.floor((bx - 16) / CHUNK_SIZE);
  const maxCx = Math.floor((bx + 16) / CHUNK_SIZE);
  const minCz = Math.floor((bz - 16) / CHUNK_SIZE);
  const maxCz = Math.floor((bz + 16) / CHUNK_SIZE);
  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const cg = loadedChunks.get(`${cx},${cz}`);
      if (cg) {
        cg.traverse(child => {
          if (child.isInstancedMesh) child.userData.lightingBaked = false;
        });
      }
    }
  }
  updateCaveLighting(1, true);
}

function updateCaveLighting(delta, force = false) {
  if (!scene) return;
  caveLightUpdateTimer += delta;
  const currentKey = getBlockKey(playerPosition.x, playerPosition.y - 0.3, playerPosition.z);
  const dayPhase = getDayPhaseInfo();
  const currentBucket = Math.floor(dayPhase.skyMultiplier * 40);
  const timeChanged = currentBucket !== lastLightBucket;

  if (!force && !timeChanged && caveLightUpdateTimer < 0.5 && currentKey === lastCaveLightBlockKey) return;

  caveLightUpdateTimer = 0;
  lastCaveLightBlockKey = currentKey;
  lastLightBucket = currentBucket;

  if (!skyColorCache) skyColorCache = new THREE.Color(0x87CEEB);
  if (!fogColorCache) fogColorCache = new THREE.Color(0x87CEEB);
  skyColorCache.copy(dayPhase.tintColor);
  fogColorCache.copy(dayPhase.tintColor);

  const hasNearbyTorch = torchMeshesMap.size > 0;
  if (ambientLightRef) {
    ambientLightRef.intensity = hasNearbyTorch ? Math.max(dayPhase.ambientIntensity, 0.38) : dayPhase.ambientIntensity;
  }
  if (sunLightRef) sunLightRef.intensity = dayPhase.sunIntensity;
  if (cloudsMesh && cloudsMesh.material) cloudsMesh.material.color.setHex(dayPhase.cloudColor);

  if (isPlayerEyesUnderwater()) {
    scene.background = new THREE.Color(0x1d4d9b);
    if (scene.fog) {
      scene.fog.color.setHex(0x1d4d9b);
      scene.fog.density = 0.11;
    }
  } else {
    scene.background = skyColorCache;
    if (scene.fog) {
      scene.fog.color.copy(fogColorCache);
      scene.fog.density = 0.025;
    }
  }

  if (force || timeChanged) {
    loadedChunks.forEach((chunkGroup) => {
      chunkGroup.traverse(child => {
        if (child.isInstancedMesh) child.userData.lightingBaked = false;
      });
    });
  }

  loadedChunks.forEach((chunkGroup) => {
    applyBlockLightingToChunk(chunkGroup);
  });
}

function init3DGame() {
  document.querySelector('.menu-container').style.display = 'none';
  document.getElementById('hotbar-wrapper').style.display = 'flex';
  document.getElementById('crosshair').style.display = 'block';
  document.getElementById('game-hud').style.display = 'flex';
  document.getElementById('death-screen').classList.remove('active');

  playerHealth = 20;
  playerFood = 20;
  playerSaturation = 5.0;
  playerExhaustion = 0.0;
  starvationTimer = 0.0;
  isPlayerDead = false;
  regenTimer = 0;
  worldTimeSeconds = 0;
  totalTicksElapsed = 0;
  lastLightBucket = -1;
  playerInventory = new Array(36).fill(null);
  craftingGrid = new Array(4).fill(null); craftingResult = null;
  tableCraftingGrid = new Array(9).fill(null); tableCraftingResult = null;
  heldItem = null; isRightDragging = false; dragVisitedSlots.clear();
  updateCursorItemVisual(); updateHUD(); renderHotbarItems();
  isGamePaused = false;

  if (animationFrameId) { cancelAnimationFrame(animationFrameId); animationFrameId = null; }
  clearAllTorchVisuals(); blockFacingMap.clear(); waterLevelMap.clear(); loadedChunks.clear(); worldBlocks.clear(); blockTypesMap.clear();
  lastChunkX = null; lastChunkZ = null;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB);
  scene.fog = new THREE.FogExp2(0x87CEEB, 0.025);

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  handGroup = createFirstPersonHand(); camera.add(handGroup); scene.add(camera);

  cloudsTexture = textureLoader.load('https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.20.4/assets/minecraft/textures/environment/clouds.png');
  cloudsTexture.wrapS = THREE.RepeatWrapping;
  cloudsTexture.wrapT = THREE.RepeatWrapping;
  cloudsTexture.magFilter = THREE.NearestFilter;
  cloudsTexture.minFilter = THREE.NearestFilter;
  cloudsTexture.repeat.set(16, 16);

  const cloudsGeo = new THREE.BoxGeometry(1000, 3.5, 1000);
  const cloudsMat = new THREE.MeshBasicMaterial({
    map: cloudsTexture, color: 0xffffff, transparent: true, opacity: 0.95, alphaTest: 0.5, side: THREE.DoubleSide, depthWrite: false
  });
  cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
  cloudsMesh.position.set(0, 50, 0);
  scene.add(cloudsMesh);

  const safeSpawn = findSafeLandSpawn();
  const spawnHeight = getTerrainHeight(safeSpawn.x, safeSpawn.z) + PLAYER_HEIGHT + 1;
  playerPosition.set(safeSpawn.x, Math.max(spawnHeight, 16), safeSpawn.z);

  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('click', () => {
      if (!isGamePaused && !isInventoryOpen && !isCraftingTableOpen && !isFurnaceOpen && !isChatOpen && !isPlayerDead) renderer.domElement.requestPointerLock();
    });
  }

  ambientLightRef = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambientLightRef);
  sunLightRef = new THREE.DirectionalLight(0xffffff, 0.8);
  sunLightRef.position.set(20, 40, 20); scene.add(sunLightRef);
  caveLightCache.clear();
  updateCaveLighting(1, true);

  steveModel = createSteveModel(); scene.add(steveModel);
  scene.add(chunkBordersGroup);
  scene.add(hitboxesGroup);
  spawnInitialMobs();

  const breakGeo = new THREE.BoxGeometry(1.002, 1.002, 1.002);
  const breakMat = new THREE.MeshBasicMaterial({ map: destroyTextures[0], transparent: true });
  breakOverlayMesh = new THREE.Mesh(breakGeo, breakMat);
  breakOverlayMesh.visible = false; scene.add(breakOverlayMesh);

  if (!eventsInitialized) {
    eventsInitialized = true;
    document.addEventListener('pointerlockchange', () => {
      if (!renderer || mainMenu.classList.contains('active') || (profileScreen && profileScreen.classList.contains('active'))) return;
      if (document.pointerLockElement !== renderer.domElement) {
        if (!isChatOpen) isGamePaused = true;
        if (!isInventoryOpen && !isCraftingTableOpen && !isFurnaceOpen && !isChatOpen && !isPlayerDead) pauseMenu.classList.add('active');
      } else {
        isGamePaused = false; isInventoryOpen = false; isCraftingTableOpen = false; isFurnaceOpen = false; activeFurnaceKey = null; isChatOpen = false;
        pauseMenu.classList.remove('active');
        document.getElementById('inventory-screen').classList.remove('active');
        document.getElementById('crafting-table-screen').classList.remove('active');
        if (document.getElementById('furnace-screen')) document.getElementById('furnace-screen').classList.remove('active');
      }
    });

    document.addEventListener('mousemove', (event) => {
      if (renderer && document.pointerLockElement === renderer.domElement && !isGamePaused && !isInventoryOpen && !isCraftingTableOpen && !isFurnaceOpen && !isChatOpen && !isPlayerDead) {
        const sensitivity = 0.002;
        euler.y -= event.movementX * sensitivity;
        euler.x -= event.movementY * sensitivity;
        euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.x));
      }
    });

    document.addEventListener('mousedown', (e) => {
      if (!renderer || mainMenu.classList.contains('active') || (profileScreen && profileScreen.classList.contains('active')) || isGamePaused || isInventoryOpen || isCraftingTableOpen || isFurnaceOpen || isChatOpen || isPlayerDead) return;
      if (document.pointerLockElement !== renderer.domElement) return;

      if (e.button === 0) {
        isMining = true;
        triggerHandSwing();

        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

        for (let i = boats.length - 1; i >= 0; i--) {
          const b = boats[i];
          const box = new THREE.Box3().setFromObject(b);
          const hitPt = new THREE.Vector3();
          if (raycaster.ray.intersectBox(box, hitPt) && camera.position.distanceTo(hitPt) < 4.5) {
            if (mountedBoat === b) mountedBoat = null;
            scene.remove(b);
            boats.splice(i, 1);
            addItemToInventory('oak_boat', 1);
            return;
          }
        }

        const pigObjects = [];
        pigs.forEach(pig => {
          if (!pig.userData.isDead) {
            const box = new THREE.Box3().setFromObject(pig);
            pigObjects.push({ pigObj: pig, box: box });
          }
        });

        let hitPigObj = null;
        let closestDist = Infinity;

        pigObjects.forEach(item => {
          const intersectionPoint = new THREE.Vector3();
          if (raycaster.ray.intersectBox(item.box, intersectionPoint)) {
            const dist = camera.position.distanceTo(intersectionPoint);
            if (dist < closestDist && dist < 4.55) {
              closestDist = dist;
              hitPigObj = item.pigObj;
            }
          }
        });

        if (hitPigObj && !hitPigObj.userData.isDead) {
          addExhaustion(0.1);
          const data = hitPigObj.userData;
          data.health -= 1;
          data.hurtTimer = 1.0;

          const pushDir = new THREE.Vector3().subVectors(hitPigObj.position, playerPosition).normalize();
          pushDir.y = 0.2;
          data.knockbackVelocity = pushDir.multiplyScalar(6.0);
          data.isFleeing = true;
          data.fleeTimer = 1.5;

          if (data.health <= 0) {
            data.isDead = true;
            playPigDeathSound();
            const dropAmount = 1 + Math.floor(Math.random() * 3);
            addItemToInventory('porkchop', dropAmount);
          } else {
            playPigSound();
          }
        }
      }
      else if (e.button === 2) {
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const meshes = [];
        loadedChunks.forEach(chunk => chunk.traverse(child => { if (child.isInstancedMesh) meshes.push(child); }));
        const intersects = raycaster.intersectObjects(meshes);

        if (intersects.length > 0 && intersects[0].distance < 5) {
          const intersect = intersects[0];
          const matrix = new THREE.Matrix4();
          intersect.object.getMatrixAt(intersect.instanceId, matrix);
          const hitPos = new THREE.Vector3().setFromMatrixPosition(matrix);
          const hitKey = getBlockKey(hitPos.x, hitPos.y, hitPos.z);
          const hitType = blockTypesMap.get(hitKey);
          if (hitType === 'crafting_table') {
            isCraftingTableOpen = true; isGamePaused = true;
            tableCraftingGrid = new Array(9).fill(null); tableCraftingResult = null;
            buildCraftingTableUI();
            document.getElementById('crafting-table-screen').classList.add('active');
            if (document.exitPointerLock) document.exitPointerLock();
            return;
          }
          if (hitType === 'furnace') {
            ensureFurnaceScreenDOM();
            isFurnaceOpen = true; isGamePaused = true;
            activeFurnaceKey = hitKey;
            buildFurnaceUI();
            document.getElementById('furnace-screen').classList.add('active');
            if (document.exitPointerLock) document.exitPointerLock();
            return;
          }
        }
        if (tryPlaceOrMountBoat()) return;
        if (tryEatHeldItem()) return;
        placeBlock();
      }
    });

    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) { isMining = false; mineProgress = 0; if (breakOverlayMesh) breakOverlayMesh.visible = false; }
    });

    document.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('keydown', (e) => {
      const isInMenus = mainMenu.classList.contains('active') || selectWorldMenu.classList.contains('active') || createWorldMenu.classList.contains('active') || (profileScreen && profileScreen.classList.contains('active'));
      if (!renderer || isInMenus || isPlayerDead || isChatOpen) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (isInventoryOpen) {
          isInventoryOpen = false;
          document.getElementById('inventory-screen').classList.remove('active');
          isGamePaused = false;
          renderer.domElement.requestPointerLock();
          return;
        }
        if (isCraftingTableOpen) {
          isCraftingTableOpen = false;
          document.getElementById('crafting-table-screen').classList.remove('active');
          isGamePaused = false;
          renderer.domElement.requestPointerLock();
          return;
        }
        if (isFurnaceOpen) {
          isFurnaceOpen = false;
          activeFurnaceKey = null;
          document.getElementById('furnace-screen').classList.remove('active');
          isGamePaused = false;
          renderer.domElement.requestPointerLock();
          return;
        }
        if (!isGamePaused) {
          isGamePaused = true;
          pauseMenu.classList.add('active');
          if (document.exitPointerLock) document.exitPointerLock();
        } else {
          pauseMenu.classList.remove('active');
          isGamePaused = false;
          renderer.domElement.requestPointerLock();
        }
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        if (pauseMenu.classList.contains('active')) return;
        if (isCraftingTableOpen) {
          isCraftingTableOpen = false;
          document.getElementById('crafting-table-screen').classList.remove('active');
          isGamePaused = false;
          renderer.domElement.requestPointerLock();
          return;
        }
        if (isFurnaceOpen) {
          isFurnaceOpen = false;
          activeFurnaceKey = null;
          document.getElementById('furnace-screen').classList.remove('active');
          isGamePaused = false;
          renderer.domElement.requestPointerLock();
          return;
        }
        isInventoryOpen = !isInventoryOpen;
        const invScreen = document.getElementById('inventory-screen');
        if (isInventoryOpen) {
          isGamePaused = true;
          buildInventoryUI();
          invScreen.classList.add('active');
          if (document.exitPointerLock) document.exitPointerLock();
        } else {
          isGamePaused = false;
          invScreen.classList.remove('active');
          renderer.domElement.requestPointerLock();
        }
      } else if (e.code === 'KeyT' && !isInventoryOpen && !isCraftingTableOpen && !isFurnaceOpen && !isGamePaused) {
        e.preventDefault();
        openGameChat('');
      } else if (e.key === '/' && !isInventoryOpen && !isCraftingTableOpen && !isFurnaceOpen && !isGamePaused) {
        e.preventDefault();
        openGameChat('/');
      } else if (e.code.startsWith('Digit') && e.code !== 'Digit0') {
        e.preventDefault();
        const digit = parseInt(e.code.replace('Digit', ''));
        if (digit >= 1 && digit <= 9) { activeHotbarSlot = digit - 1; updateHotbarSelection(); }
      } else if (e.code === 'F2') { e.preventDefault(); takeScreenshot(); }
      else if (e.code === 'F5') { e.preventDefault(); cameraMode = (cameraMode + 1) % 3; }
      else if (e.code === 'F3') { e.preventDefault(); showDebug = !showDebug; debugDiv.style.display = showDebug ? 'block' : 'none'; }
      else if (e.code === 'KeyB' && showDebug) { e.preventDefault(); showHitboxes = !showHitboxes; addChatMessage(`Hitboxes: ${showHitboxes ? 'shown' : 'hidden'}`); }
      else if (e.code === 'KeyG' && showDebug) { e.preventDefault(); showChunkBorders = !showChunkBorders; updateChunkBorders(); }
      else { handleKey(e, true); }
    });

    document.addEventListener('keyup', (e) => handleKey(e, false));
    window.addEventListener('resize', () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  const clock = new THREE.Clock();
  let frameCount = 0, fps = 60, lastTime = performance.now();

  function animate() {
    if (mainMenu.classList.contains('active') || (profileScreen && profileScreen.classList.contains('active'))) return;
    animationFrameId = requestAnimationFrame(animate);

    const now = performance.now(); frameCount++;
    if (now - lastTime >= 1000) { fps = Math.round((frameCount * 1000) / (now - lastTime)); frameCount = 0; lastTime = now; }

    const delta = Math.min(clock.getDelta(), 0.1);
    if (!isPlayerDead) updateFurnaces(delta);

    if (cloudsTexture) cloudsTexture.offset.x += delta * 0.008;
    if (cloudsMesh) {
      cloudsMesh.position.x = playerPosition.x;
      cloudsMesh.position.z = playerPosition.z;
    }

    if (isGamePaused || isPlayerDead) { if (renderer && scene && camera) renderer.render(scene, camera); return; }

    worldTimeSeconds = (worldTimeSeconds + delta) % DAY_CYCLE_DURATION;
    totalTicksElapsed += delta * 20;

    mobSpawnTimer += delta;
    if (mobSpawnTimer >= 8.0) {
      mobSpawnTimer = 0;
      if (Math.random() < 0.5) {
        trySpawnPigPack(playerPosition.x, playerPosition.z);
      }
    }

    updateWaterTextureAnimation(delta);
    updateWaterFlow(delta);
    updateBoats(delta);
    updatePlayer(delta);
    checkCactusCollision(delta);
    updateNaturalRegeneration(delta);
    updateStevePosition(delta);
    updatePigs(delta);
    updateHitboxes();
    updateCameraPosition();
    updateCaveLighting(delta);
    updateChunksAroundPlayer(); updateRaycastAndMining(delta); updateFirstPersonHand(delta);

    if (showChunkBorders) updateChunkBorders();

    if (showDebug) {
      const px = playerPosition.x.toFixed(3), py = (playerPosition.y - PLAYER_HEIGHT).toFixed(3), pz = playerPosition.z.toFixed(3);
      let angle = THREE.MathUtils.radToDeg(euler.y) % 360; if (angle < 0) angle += 360;
      let facing = "Sul (+Z)";
      if (angle >= 45 && angle < 135) facing = "Oeste (-X)";
      else if (angle >= 135 && angle < 225) facing = "Norte (-Z)";
      else if (angle >= 225 && angle < 315) facing = "Leste (+X)";

      const phaseInfo = getDayPhaseInfo();
      const mins = Math.floor(worldTimeSeconds / 60);
      const secs = Math.floor(worldTimeSeconds % 60);
      debugDiv.innerHTML = `Minecraft 1.20.4<br>${fps} fps / ${loadedChunks.size} chunks<br>XYZ: ${px} / ${py} / ${pz}<br>Facing: ${facing} (${angle.toFixed(1)}°)<br>Tempo: ${phaseInfo.phaseName} (${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')} / 20:00)<br>Fome: ${playerFood}/20 | Sat: ${playerSaturation.toFixed(1)} | Exaust: ${playerExhaustion.toFixed(2)}`;
    }

    if (renderer && scene && camera) renderer.render(scene, camera);
  }
  animate();
}

function handleKey(e, isDown) {
  switch (e.code) {
    case 'KeyW': moveState.forward = isDown; break;
    case 'KeyS': moveState.backward = isDown; break;
    case 'KeyA': moveState.left = isDown; break;
    case 'KeyD': moveState.right = isDown; break;
    case 'Space': moveState.jump = isDown; break;
  }
}

function checkCactusCollision(delta) {
  const px = playerPosition.x, py = playerPosition.y, pz = playerPosition.z;
  const pFeetY = py - PLAYER_HEIGHT;

  let touchingCactus = false;
  for (let dx = -0.35; dx <= 0.35; dx += 0.35) {
    for (let dz = -0.35; dz <= 0.35; dz += 0.35) {
      for (let dy = 0; dy <= PLAYER_HEIGHT; dy += 0.5) {
        const checkKey = getBlockKey(px + dx, pFeetY + dy, pz + dz);
        if (blockTypesMap.get(checkKey) === 'cactus') {
          touchingCactus = true;
          break;
        }
      }
      if (touchingCactus) break;
    }
    if (touchingCactus) break;
  }

  if (touchingCactus) {
    cactusDamageTimer += delta;
    if (cactusDamageTimer >= 0.5) {
      cactusDamageTimer = 0;
      playerHealth = Math.max(0, playerHealth - 1);
      addExhaustion(0.1);
      updateHUD();
      playRandomHitSound();
      if (playerHealth <= 0) {
        triggerPlayerDeath("Espetado por um cacto");
      }
    }
  } else {
    cactusDamageTimer = 0.5;
  }
}

const ORE_TYPES = new Set([
  'coal_ore', 'iron_ore', 'copper_ore', 'gold_ore',
  'lapis_ore', 'emerald_ore', 'redstone_ore', 'diamond_ore'
]);

const PICKAXE_TIERS = {
  wooden_pickaxe: 1,
  golden_pickaxe: 1,
  stone_pickaxe: 2,
  iron_pickaxe: 3,
  diamond_pickaxe: 4
};

const BLOCK_REQUIRED_TIER = {
  stone: 1,
  cobblestone: 1,
  furnace: 1,
  coal_ore: 1,
  copper_ore: 2,
  iron_ore: 2,
  lapis_ore: 2,
  gold_ore: 3,
  redstone_ore: 3,
  diamond_ore: 3,
  emerald_ore: 3
};

const ORE_DROPS = {
  coal_ore: { item: 'coal', min: 1, max: 1 },
  copper_ore: { item: 'raw_copper', min: 2, max: 5 },
  iron_ore: { item: 'raw_iron', min: 1, max: 1 },
  lapis_ore: { item: 'lapis_lazuli', min: 4, max: 9 },
  gold_ore: { item: 'raw_gold', min: 1, max: 1 },
  redstone_ore: { item: 'redstone', min: 4, max: 5 },
  diamond_ore: { item: 'diamond', min: 1, max: 1 },
  emerald_ore: { item: 'emerald', min: 1, max: 1 }
};

function getPickaxeTier(toolType) {
  return PICKAXE_TIERS[toolType] || 0;
}

function canHarvestBlock(blockType, toolType) {
  const reqTier = BLOCK_REQUIRED_TIER[blockType];
  if (reqTier === undefined) return true;
  return getPickaxeTier(toolType) >= reqTier;
}

function getEffectiveMineTime() {
  let baseTime = 0.75;
  if (!targetedBlock) return baseTime;

  const blockType = blockTypesMap.get(targetedBlock.key);
  if (blockType === 'wood') baseTime = 2.0;
  if (blockType === 'cactus') baseTime = 1.0;
  if (blockType === 'planks' || blockType === 'crafting_table') baseTime = 1.5;

  const isRockOrOre = blockType === 'stone' || blockType === 'cobblestone' || blockType === 'furnace' || ORE_TYPES.has(blockType);
  if (isRockOrOre) {
    const canHarvest = canHarvestBlock(blockType, selectedBlockType);
    const speedByPickaxe = {
      wooden_pickaxe: canHarvest ? 1.15 : 3.75,
      stone_pickaxe: canHarvest ? 0.60 : 1.90,
      iron_pickaxe: 0.40,
      diamond_pickaxe: 0.30,
      golden_pickaxe: canHarvest ? 0.25 : 1.25
    };
    return speedByPickaxe[selectedBlockType] ?? 7.5;
  }

  return baseTime;
}

function updateRaycastAndMining(delta) {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const meshes = [];
  loadedChunks.forEach(chunk => chunk.traverse(child => { if (child.isInstancedMesh) meshes.push(child); }));
  const torchTargets = Array.from(torchMeshesMap.values());
  const intersects = raycaster.intersectObjects([...meshes, ...torchTargets], true);

  if (intersects.length > 0 && intersects[0].distance < 5) {
    const intersect = intersects[0];

    let hitTorchGroup = intersect.object;
    while (hitTorchGroup && !hitTorchGroup.parent?.isScene) {
      if (torchMeshesMap.get(getBlockKey(hitTorchGroup.position.x, hitTorchGroup.position.y, hitTorchGroup.position.z)) === hitTorchGroup) {
        break;
      }
      hitTorchGroup = hitTorchGroup.parent;
    }

    if (hitTorchGroup && torchMeshesMap.get(getBlockKey(hitTorchGroup.position.x, hitTorchGroup.position.y, hitTorchGroup.position.z)) === hitTorchGroup) {
      const tPos = hitTorchGroup.position;
      const tKey = getBlockKey(tPos.x, tPos.y, tPos.z);
      targetedBlock = { key: tKey, position: tPos.clone() };
      if (breakOverlayMesh) breakOverlayMesh.visible = false;
      if (isMining) {
        breakBlock(tPos);
        isMining = false;
        mineProgress = 0;
        targetedBlock = null;
      }
      return;
    }

    const instanceId = intersect.instanceId, instancedMesh = intersect.object;
    if (instancedMesh.userData.hiddenInstances?.has(instanceId)) {
      targetedBlock = null; if (breakOverlayMesh) breakOverlayMesh.visible = false; return;
    }
    const matrix = new THREE.Matrix4(); instancedMesh.getMatrixAt(instanceId, matrix);
    const position = new THREE.Vector3().setFromMatrixPosition(matrix);
    const blockKey = getBlockKey(position.x, position.y, position.z);

    if (!targetedBlock || targetedBlock.key !== blockKey) { targetedBlock = { key: blockKey, position: position.clone() }; mineProgress = 0; }

    if (isMining) {
      const currentMineTime = getEffectiveMineTime();
      mineProgress += delta;
      const stage = Math.min(8, Math.floor((mineProgress / currentMineTime) * 9));
      breakOverlayMesh.position.copy(position);
      breakOverlayMesh.material.map = destroyTextures[stage];
      breakOverlayMesh.visible = true;

      if (mineProgress >= currentMineTime) {
        breakBlock(position); isMining = false; mineProgress = 0;
        breakOverlayMesh.visible = false; targetedBlock = null;
      }
    } else { breakOverlayMesh.visible = false; mineProgress = 0; }
  } else { targetedBlock = null; if (breakOverlayMesh) breakOverlayMesh.visible = false; if (!isMining) mineProgress = 0; }
}

function breakBlock(pos) {
  const key = getBlockKey(pos.x, pos.y, pos.z);
  const brokenType = blockTypesMap.get(key);
  if (!brokenType) return;

  addExhaustion(0.005);

  if (brokenType === 'stone') {
    if (canHarvestBlock('stone', selectedBlockType)) addItemToInventory('cobblestone', 1);
  } else if (brokenType === 'cobblestone') {
    if (canHarvestBlock('cobblestone', selectedBlockType)) addItemToInventory('cobblestone', 1);
  } else if (brokenType === 'furnace') {
    if (canHarvestBlock('furnace', selectedBlockType)) addItemToInventory('furnace', 1);
    const fState = furnacesData.get(key);
    if (fState) {
      fState.slots.forEach(s => { if (s) addItemToInventory(s.type, s.count); });
      furnacesData.delete(key);
    }
  } else if (ORE_TYPES.has(brokenType)) {
    if (canHarvestBlock(brokenType, selectedBlockType)) {
      const dropInfo = ORE_DROPS[brokenType];
      if (dropInfo) {
        const amount = dropInfo.min + Math.floor(Math.random() * (dropInfo.max - dropInfo.min + 1));
        addItemToInventory(dropInfo.item, amount);
      }
    }
  } else {
    let itemDrop = brokenType;
    if (brokenType === 'grass') itemDrop = 'dirt';
    addItemToInventory(itemDrop, 1);
  }

  if (brokenType === 'torch') {
    removeTorchVisual(key);
  }
  worldBlocks.delete(key);
  blockTypesMap.delete(key);
  blockFacingMap.delete(key);
  if (breakOverlayMesh) breakOverlayMesh.visible = false;
  targetedBlock = null; mineProgress = 0;
  invalidateNearbyChunksLighting(pos.x, pos.z);
  if (brokenType === 'water') {
    waterLevelMap.delete(key);
  }
  if (brokenType !== 'torch') {
    rebuildChunk(Math.floor(pos.x / CHUNK_SIZE), Math.floor(pos.z / CHUNK_SIZE));
  }
}

function placeBlock() {
  const currentSlotItem = playerInventory[activeHotbarSlot];
  if (!currentSlotItem || currentSlotItem.count <= 0) return;
  if (nonPlaceableItems.has(currentSlotItem.type)) { triggerHandSwing(); return; }

  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const meshes = [];
  loadedChunks.forEach(chunk => chunk.traverse(child => { if (child.isInstancedMesh) meshes.push(child); }));
  const intersects = raycaster.intersectObjects(meshes);

  if (intersects.length > 0 && intersects[0].distance < 5) {
    const intersect = intersects[0], normal = intersect.face.normal;
    const matrix = new THREE.Matrix4(); intersect.object.getMatrixAt(intersect.instanceId, matrix);
    const hitBlockPos = new THREE.Vector3().setFromMatrixPosition(matrix);

    const bx = Math.round(hitBlockPos.x + normal.x), by = Math.round(hitBlockPos.y + normal.y), bz = Math.round(hitBlockPos.z + normal.z);
    const playerBox = new THREE.Box3(new THREE.Vector3(playerPosition.x - 0.3, playerPosition.y - PLAYER_HEIGHT, playerPosition.z - 0.3), new THREE.Vector3(playerPosition.x + 0.3, playerPosition.y, playerPosition.z + 0.3));
    const newBlockBox = new THREE.Box3(new THREE.Vector3(bx, by, bz), new THREE.Vector3(bx + 1, by + 1, bz + 1));

    if (playerBox.intersectsBox(newBlockBox)) return;

    const key = getBlockKey(bx, by, bz);
    if (worldBlocks.has(key) && blockTypesMap.get(key) !== 'water') return;

    if (currentSlotItem.type === 'torch') {
      if (normal.y < 0) return;
      let wallFace = 'floor';
      if (normal.x > 0.5) wallFace = 'px';
      else if (normal.x < -0.5) wallFace = 'nx';
      else if (normal.z > 0.5) wallFace = 'pz';
      else if (normal.z < -0.5) wallFace = 'nz';

      worldBlocks.set(key, true);
      blockTypesMap.set(key, 'torch');
      torchWallFaceMap.set(key, wallFace);
      addTorchVisual(bx, by, bz);

      currentSlotItem.count -= 1;
      if (currentSlotItem.count <= 0) playerInventory[activeHotbarSlot] = null;
      renderHotbarItems();
      invalidateNearbyChunksLighting(bx, bz);
      triggerHandSwing();
      return;
    }

    worldBlocks.set(key, true); blockTypesMap.set(key, currentSlotItem.type);
    if (currentSlotItem.type === 'water') {
      waterLevelMap.set(key, 0);
    }
    if (currentSlotItem.type === 'furnace' || currentSlotItem.type === 'crafting_table') {
      const lookFacing = getPlayerHorizontalFacing();
      const oppositeFacing = { px: 'nx', nx: 'px', pz: 'nz', nz: 'pz' }[lookFacing] || 'pz';
      blockFacingMap.set(key, oppositeFacing);
    }
    currentSlotItem.count -= 1; if (currentSlotItem.count <= 0) playerInventory[activeHotbarSlot] = null;
    renderHotbarItems();
    invalidateNearbyChunksLighting(bx, bz);
    rebuildChunk(Math.floor(bx / CHUNK_SIZE), Math.floor(bz / CHUNK_SIZE));
    triggerHandSwing();
  }
}

const waterLevelMap = new Map();
let waterFlowTimer = 0;
const WATER_TICK_INTERVAL = 0.25;

function isWaterBlock(x, y, z) {
  const key = getBlockKey(x, y, z);
  return worldBlocks.has(key) && blockTypesMap.get(key) === 'water';
}

function isPlayerInWater() {
  const px = playerPosition.x;
  const pz = playerPosition.z;
  const feetY = playerPosition.y - PLAYER_HEIGHT + 0.1;
  const waistY = playerPosition.y - PLAYER_HEIGHT * 0.55;
  return isWaterBlock(px, feetY, pz) || isWaterBlock(px, waistY, pz);
}

function isPlayerEyesUnderwater() {
  return isWaterBlock(playerPosition.x, playerPosition.y - 0.1, playerPosition.z);
}

function canWaterSpreadInto(bx, by, bz) {
  if (by < 1 || by > 35) return false;
  const k = getBlockKey(bx, by, bz);
  if (!worldBlocks.has(k)) return true;
  return blockTypesMap.get(k) === 'torch';
}

function setWaterBlock(bx, by, bz, level, dirtyChunks) {
  const k = getBlockKey(bx, by, bz);
  if (blockTypesMap.get(k) === 'torch') {
    removeTorchVisual(k);
    addItemToInventory('torch', 1);
  }
  worldBlocks.set(k, true);
  blockTypesMap.set(k, 'water');
  waterLevelMap.set(k, level);
  dirtyChunks.add(`${Math.floor(bx / CHUNK_SIZE)},${Math.floor(bz / CHUNK_SIZE)}`);
}

function updateWaterFlow(delta) {
  waterFlowTimer += delta;
  if (waterFlowTimer < 0.45) return;
  waterFlowTimer = 0;

  if (waterLevelMap.size === 0) return;

  const pBx = Math.floor(playerPosition.x);
  const pBz = Math.floor(playerPosition.z);
  const dirtyChunks = new Set();
  const horizDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let operations = 0;

  for (const [key, lvl] of waterLevelMap.entries()) {
    if (operations >= 6) break;
    const [wx, wy, wz] = key.split(',').map(Number);
    if (Math.abs(wx - pBx) > 8 || Math.abs(wz - pBz) > 8) continue;

    if (!isWaterBlock(wx, wy, wz)) {
      waterLevelMap.delete(key);
      continue;
    }

    if (canWaterSpreadInto(wx, wy - 1, wz)) {
      setWaterBlock(wx, wy - 1, wz, 8, dirtyChunks);
      operations++;
      continue;
    }

    const effectiveLvl = (lvl === 8) ? 0 : lvl;
    if (effectiveLvl < 7 && (isSolidBlock(wx, wy - 1, wz) || isWaterBlock(wx, wy - 1, wz))) {
      const nextLvl = effectiveLvl + 1;
      for (let d = 0; d < 4 && operations < 6; d++) {
        const nx = wx + horizDirs[d][0];
        const nz = wz + horizDirs[d][1];
        if (canWaterSpreadInto(nx, wy, nz)) {
          setWaterBlock(nx, wy, nz, nextLvl, dirtyChunks);
          operations++;
        }
      }
    } else if (effectiveLvl >= 7) {
      waterLevelMap.delete(key);
    }
  }

  if (dirtyChunks.size > 0) {
    dirtyChunks.forEach(cKey => {
      const [cx, cz] = cKey.split(',').map(Number);
      if (loadedChunks.has(cKey)) {
        rebuildChunk(cx, cz);
      }
    });
  }
}

function isSolidBlock(x, y, z) {
  const key = getBlockKey(x, y, z);
  const type = blockTypesMap.get(key);
  return worldBlocks.has(key) && type !== 'water' && type !== 'torch';
}

function updatePlayer(delta) {
  if (mountedBoat) return;
  const inWater = isPlayerInWater();
  const baseSpeed = inWater ? 3.6 : 7.0;
  const speed = baseSpeed * delta;
  const direction = new THREE.Vector3();

  if (moveState.forward) direction.z -= 1;
  if (moveState.backward) direction.z += 1;
  if (moveState.left) direction.x -= 1;
  if (moveState.right) direction.x += 1;

  direction.normalize(); direction.applyEuler(new THREE.Euler(0, euler.y, 0));
  const nextX = playerPosition.x + direction.x * speed;
  const nextZ = playerPosition.z + direction.z * speed;
  const bodyY1 = playerPosition.y - PLAYER_HEIGHT, bodyY2 = playerPosition.y - 0.5;

  if (!isSolidBlock(nextX, bodyY1, playerPosition.z) && !isSolidBlock(nextX, bodyY2, playerPosition.z)) playerPosition.x = nextX;
  if (!isSolidBlock(playerPosition.x, bodyY1, nextZ) && !isSolidBlock(playerPosition.x, bodyY2, nextZ)) playerPosition.z = nextZ;

  if (inWater && (moveState.forward || moveState.backward || moveState.left || moveState.right)) {
    addExhaustion(0.01 * delta * 20);
  }

  const wasFalling = playerVelocityY;
  if (inWater) {
    playerVelocityY += (GRAVITY * 0.16) * delta;
    playerVelocityY *= Math.pow(0.18, delta);
    if (moveState.jump) {
      playerVelocityY = 4.6;
    } else if (playerVelocityY < -2.4) {
      playerVelocityY = -2.4;
    }
  } else {
    playerVelocityY += GRAVITY * delta;
    if (moveState.jump && isGrounded) {
      playerVelocityY = JUMP_FORCE;
      isGrounded = false;
      addExhaustion(0.05);
    }
  }

  playerPosition.y += playerVelocityY * delta;
  const newFeetY = playerPosition.y - PLAYER_HEIGHT;

  if (isSolidBlock(playerPosition.x, newFeetY, playerPosition.z)) {
    playerPosition.y = Math.floor(newFeetY) + 1 + PLAYER_HEIGHT;
    if (!inWater && wasFalling < -14.0) {
      const fallDamage = Math.floor(Math.abs(wasFalling) - 13);
      if (fallDamage > 0) {
        playerHealth = Math.max(0, playerHealth - fallDamage);
        addExhaustion(0.1);
        updateHUD(); playRandomHitSound();
        if (playerHealth <= 0) triggerPlayerDeath("Você caiu de um lugar alto");
      }
    }
    playerVelocityY = 0; isGrounded = true;
  } else { isGrounded = false; }
}

function updateStevePosition(delta) {
  if (!steveModel) return;
  steveModel.position.set(playerPosition.x, (playerPosition.y - PLAYER_HEIGHT) - 0.05, playerPosition.z);
  steveModel.rotation.y = euler.y + Math.PI;
  steveModel.visible = (cameraMode !== 0);

  const isMoving = (moveState.forward || moveState.backward || moveState.left || moveState.right) && isGrounded;
  const { leftArm, rightArm, leftLeg, rightLeg, capePivot } = steveModel.userData;
  if (isMoving) {
    walkTime += delta * 10;
    const angle = Math.sin(walkTime) * 0.65;
    leftArm.rotation.x = angle;
    rightArm.rotation.x = -angle;
    leftLeg.rotation.x = -angle;
    rightLeg.rotation.x = angle;
    if (capePivot) {
      capePivot.rotation.x = 0.55 + Math.abs(Math.sin(walkTime)) * 0.18;
    }
  } else {
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, 0.2);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, 0.2);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, 0.2);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, 0.2);
    if (capePivot) {
      capePivot.rotation.x = THREE.MathUtils.lerp(capePivot.rotation.x, 0.18, 0.15);
    }
  }
}

function updateCameraPosition() {
  const dist = 4.0;
  if (cameraMode === 0) { camera.position.copy(playerPosition); camera.quaternion.setFromEuler(euler); }
  else if (cameraMode === 1) {
    const dir = new THREE.Vector3(0, 0, 1).applyEuler(euler);
    camera.position.copy(playerPosition).addScaledVector(dir, dist); camera.quaternion.setFromEuler(euler);
  } else if (cameraMode === 2) {
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(euler);
    camera.position.copy(playerPosition).addScaledVector(dir, dist);
    camera.quaternion.setFromEuler(new THREE.Euler(-euler.x, euler.y + Math.PI, 0, 'YXZ'));
  }
}

let lastChunkX = null, lastChunkZ = null;
function updateChunksAroundPlayer() {
  const playerChunkX = Math.floor(playerPosition.x / CHUNK_SIZE);
  const playerChunkZ = Math.floor(playerPosition.z / CHUNK_SIZE);
  if (playerChunkX === lastChunkX && playerChunkZ === lastChunkZ) return;
  lastChunkX = playerChunkX; lastChunkZ = playerChunkZ;

  const chunkRadius = Math.floor(RENDER_DISTANCE);
  for (let x = -chunkRadius; x <= chunkRadius; x++) {
    for (let z = -chunkRadius; z <= chunkRadius; z++) {
      const chunkKey = `${playerChunkX + x},${playerChunkZ + z}`;
      if (!loadedChunks.has(chunkKey)) generateChunk(playerChunkX + x, playerChunkZ + z);
    }
  }
  unloadDistantChunks(playerChunkX, playerChunkZ);
}

function unloadChunk(chunkKey) {
  if (!loadedChunks.has(chunkKey)) return;
  const [cx, cz] = chunkKey.split(',').map(Number);

  for (let i = pigs.length - 1; i >= 0; i--) {
    const pigChunkX = Math.floor(pigs[i].position.x / CHUNK_SIZE);
    const pigChunkZ = Math.floor(pigs[i].position.z / CHUNK_SIZE);
    if (pigChunkX === cx && pigChunkZ === cz) {
      scene.remove(pigs[i]);
      pigs.splice(i, 1);
    }
  }

  const chunkGroup = loadedChunks.get(chunkKey);
  scene.remove(chunkGroup);
  const disposedGeometries = new Set();
  chunkGroup.traverse(child => {
    if (child.isInstancedMesh && child.geometry && child.geometry !== _sharedBlockBoxGeo && !disposedGeometries.has(child.geometry)) {
      child.geometry.dispose(); disposedGeometries.add(child.geometry);
    }
  });
  caveLightCache.clear();
  loadedChunks.delete(chunkKey);
}

function unloadDistantChunks(playerChunkX, playerChunkZ) {
  const chunkRadius = Math.floor(RENDER_DISTANCE);
  for (const chunkKey of Array.from(loadedChunks.keys())) {
    const [cx, cz] = chunkKey.split(',').map(Number);
    if (Math.abs(cx - playerChunkX) > chunkRadius || Math.abs(cz - playerChunkZ) > chunkRadius) unloadChunk(chunkKey);
  }
}

function pseudoNoise(nx, nz) {
  return Math.sin(nx * 1.5 + Math.cos(nz * 1.2)) * Math.cos(nz * 1.5 - Math.sin(nx * 1.2));
}

function getTerrainHeight(x, z) {
  const seedOffsetX = (currentWorldSeed % 1000) * 0.5;
  const seedOffsetZ = Math.floor(currentWorldSeed / 1000) * 0.5;

  const nx = (x * 0.01) + seedOffsetX;
  const nz = (z * 0.01) + seedOffsetZ;

  let elevation = Math.sin(nx * 0.9) * Math.cos(nz * 0.9) * 7;
  let hills = Math.abs(pseudoNoise(nx * 1.8, nz * 1.8));
  hills = Math.pow(hills, 1.4) * 10;
  let microHills = Math.sin(nx * 4.5) * Math.cos(nz * 4.5) * 1.5;

  let baseHeight = 14;
  let finalHeight = baseHeight + elevation + hills + microHills;
  return Math.floor(Math.max(9, finalHeight));
}

function isDesertBiome(worldX, worldZ) {
  const seedOffsetX = (currentWorldSeed % 1000) * 15.0;
  const seedOffsetZ = Math.floor(currentWorldSeed / 1000) * 15.0;

  const nx = (worldX + seedOffsetX) * 0.02;
  const nz = (worldZ + seedOffsetZ) * 0.02;

  const noise = Math.sin(nx) * Math.cos(nz) + Math.sin(nx * 0.5) * 0.5;
  return noise > 0.3;
}

function seededRand(x, y, z, salt = 0) {
  const val = Math.sin(x * 12.9898 + y * 4.1414 + z * 78.233 + currentWorldSeed + salt * 31.7) * 43758.5453;
  return val - Math.floor(val);
}

function placeLeafIfEmpty(x, y, z) {
  const key = getBlockKey(x, y, z);
  if (!worldBlocks.has(key)) {
    worldBlocks.set(key, true);
    blockTypesMap.set(key, 'leaf');
  }
}

function canPlaceTreeAt(worldX, surfaceHeight, worldZ) {
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      for (let dy = 1; dy <= 7; dy++) {
        const checkKey = getBlockKey(worldX + dx, surfaceHeight + dy, worldZ + dz);
        if (blockTypesMap.get(checkKey) === 'wood') {
          return false;
        }
      }
    }
  }
  return true;
}

function generateOakTree(worldX, surfaceHeight, worldZ) {
  if (!canPlaceTreeAt(worldX, surfaceHeight, worldZ)) return;

  const heightRoll = seededRand(worldX, surfaceHeight, worldZ, 1);
  const trunkHeight = heightRoll < 0.45 ? 4 : (heightRoll < 0.85 ? 5 : 6);
  const topY = surfaceHeight + trunkHeight;

  for (let t = 1; t <= trunkHeight; t++) {
    const woodKey = getBlockKey(worldX, surfaceHeight + t, worldZ);
    worldBlocks.set(woodKey, true);
    blockTypesMap.set(woodKey, 'wood');
  }

  for (let dy = -2; dy <= -1; dy++) {
    const ly = topY + dy;
    for (let fx = -2; fx <= 2; fx++) {
      for (let fz = -2; fz <= 2; fz++) {
        if (fx === 0 && fz === 0) continue;
        const isCorner = Math.abs(fx) === 2 && Math.abs(fz) === 2;
        if (isCorner && seededRand(worldX + fx, ly, worldZ + fz, 2) < 0.6) {
          continue;
        }
        placeLeafIfEmpty(worldX + fx, ly, worldZ + fz);
      }
    }
  }

  for (let fx = -1; fx <= 1; fx++) {
    for (let fz = -1; fz <= 1; fz++) {
      if (fx === 0 && fz === 0) continue;
      placeLeafIfEmpty(worldX + fx, topY, worldZ + fz);
    }
  }

  const crownTopY = topY + 1;
  placeLeafIfEmpty(worldX, crownTopY, worldZ);
  placeLeafIfEmpty(worldX + 1, crownTopY, worldZ);
  placeLeafIfEmpty(worldX - 1, crownTopY, worldZ);
  placeLeafIfEmpty(worldX, crownTopY, worldZ + 1);
  placeLeafIfEmpty(worldX, crownTopY, worldZ - 1);
}

function noise3D(x, y, z, seedOffset = 0) {
  const s = currentWorldSeed + seedOffset;
  const n1 = Math.sin(x * 0.11 + y * 0.13 + z * 0.09 + s * 0.017);
  const n2 = Math.cos(x * 0.07 - y * 0.15 + z * 0.12 - s * 0.023);
  const n3 = Math.sin((x + z) * 0.05 - y * 0.19 + s * 0.031);
  return (n1 + n2 + n3) / 3;
}

function isCaveCarved(worldX, y, worldZ, surfaceHeight) {
  if (y <= 1 || y > surfaceHeight) return false;

  const depth = surfaceHeight - y;

  const cheeseVal = noise3D(worldX * 0.62, y * 0.78, worldZ * 0.62, 101);
  const isCheese = depth >= 2 && cheeseVal > 0.52;

  const spagA = noise3D(worldX * 0.82, y * 0.92, worldZ * 0.82, 202);
  const spagB = noise3D(worldX * 0.86 + 19.3, y * 0.78 - 11.7, worldZ * 0.86 + 7.1, 303);
  const isSpaghetti = depth >= 0 && Math.abs(spagA) < 0.115 && Math.abs(spagB) < 0.115;

  const noodA = noise3D(worldX * 1.35, y * 1.45, worldZ * 1.35, 404);
  const noodB = noise3D(worldX * 1.3 - 5.4, y * 1.4 + 13.2, worldZ * 1.3 - 9.8, 505);
  const isNoodle = depth >= 2 && Math.abs(noodA) < 0.065 && Math.abs(noodB) < 0.065;

  return isCheese || isSpaghetti || isNoodle;
}

function pickOreForPosition(x, y, z, surfaceHeight, isDesert) {
  const hash = seededRand(x, y, z, 99);

  if (y <= 5 && hash > 0.9965) return 'diamond_ore';
  if (y <= 6 && hash > 0.9910) return 'redstone_ore';
  if (y <= 12 && hash > 0.9860) return 'gold_ore';
  if (hash > 0.9350) return 'iron_ore';
  if (hash > 0.8200) return 'coal_ore';

  return 'stone';
}

function generateChunk(chunkX, chunkZ) {
  const SEA_LEVEL = 15;

  for (let x = 0; x < CHUNK_SIZE; x++) {
    for (let z = 0; z < CHUNK_SIZE; z++) {
      const worldX = x + chunkX * CHUNK_SIZE;
      const worldZ = z + chunkZ * CHUNK_SIZE;
      const surfaceHeight = getTerrainHeight(worldX, worldZ);
      const isDesert = isDesertBiome(worldX, worldZ);

      const maxHeight = Math.max(surfaceHeight, SEA_LEVEL);
      for (let y = 0; y <= maxHeight; y++) {
        const key = getBlockKey(worldX, y, worldZ);

        if (!blockTypesMap.has(key)) {
          if (y <= surfaceHeight) {
            if (isCaveCarved(worldX, y, worldZ, surfaceHeight)) {
              worldBlocks.delete(key);
              blockTypesMap.delete(key);
              continue;
            }

            worldBlocks.set(key, true);

            if (y === surfaceHeight) {
              if (isDesert) {
                blockTypesMap.set(key, 'sand');

                const cactusCheck = Math.sin(worldX * 12.9898 + worldZ * 78.233 + currentWorldSeed) * 43758.5453;
                if (Math.abs(cactusCheck % 1) > 0.995 && surfaceHeight > SEA_LEVEL) {
                  for (let c = 1; c <= 2; c++) {
                    const cactusKey = getBlockKey(worldX, surfaceHeight + c, worldZ);
                    worldBlocks.set(cactusKey, true);
                    blockTypesMap.set(cactusKey, 'cactus');
                  }
                }
              } else {
                if (surfaceHeight > 21) {
                  blockTypesMap.set(key, 'stone');
                } else {
                  blockTypesMap.set(key, 'grass');

                  if (x >= 3 && x <= CHUNK_SIZE - 4 && z >= 3 && z <= CHUNK_SIZE - 4) {
                    const treeCheck = Math.sin(worldX * 12.9898 + worldZ * 78.233 + currentWorldSeed) * 43758.5453;
                    if (Math.abs(treeCheck % 1) > 0.975 && surfaceHeight > SEA_LEVEL && surfaceHeight <= 19) {
                      generateOakTree(worldX, surfaceHeight, worldZ);
                    }
                  }
                }
              }
            } else if (y > surfaceHeight - 3 && surfaceHeight <= 21) {
              blockTypesMap.set(key, isDesert ? 'sand' : 'dirt');
            } else {
              blockTypesMap.set(key, pickOreForPosition(worldX, y, worldZ, surfaceHeight, isDesert));
            }
          } else if (y <= SEA_LEVEL && y > surfaceHeight) {
            worldBlocks.set(key, true);
            blockTypesMap.set(key, 'water');
          }
        }
      }
    }
  }

  buildChunkMesh(chunkX, chunkZ);

  if (Math.random() < 0.25 && pigs.length < MAX_PIGS) {
    const chunkCenterX = chunkX * CHUNK_SIZE + 8;
    const chunkCenterZ = chunkZ * CHUNK_SIZE + 8;
    trySpawnPigPack(chunkCenterX, chunkCenterZ);
  }
}

function rebuildChunk(chunkX, chunkZ) {
  const chunkKey = `${chunkX},${chunkZ}`;
  if (loadedChunks.has(chunkKey)) {
    unloadChunk(chunkKey);
  }
  buildChunkMesh(chunkX, chunkZ);
}

const _occludingDirs = [
  [1, 0, 0], [-1, 0, 0],
  [0, 1, 0], [0, -1, 0],
  [0, 0, 1], [0, 0, -1]
];

function isBlockOccluding(bx, by, bz) {
  if (by > 35) return false;
  const k = getBlockKey(bx, by, bz);
  if (!worldBlocks.has(k)) return false;
  const t = blockTypesMap.get(k);
  return Boolean(t && t !== 'water' && t !== 'leaf' && t !== 'torch');
}

function hasAnyExposedFace(wx, wy, wz, type) {
  if (type === 'water' || type === 'leaf' || type === 'torch') return true;
  for (let i = 0; i < 6; i++) {
    const [dx, dy, dz] = _occludingDirs[i];
    if (!isBlockOccluding(wx + dx, wy + dy, wz + dz)) return true;
  }
  return false;
}

const _sharedBlockBoxGeo = new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);

function buildChunkMesh(chunkX, chunkZ) {
  const chunkKey = `${chunkX},${chunkZ}`;
  const blocksData = {
    grass: [], sand: [], cactus: [], water: [], dirt: [], stone: [], cobblestone: [],
    coal_ore: [], iron_ore: [], copper_ore: [], gold_ore: [],
    lapis_ore: [], emerald_ore: [], redstone_ore: [], diamond_ore: [],
    wood: [], planks: [], leaf: [],
    crafting_table_pz: [], crafting_table_nz: [], crafting_table_px: [], crafting_table_nx: [],
    furnace_pz: [], furnace_nz: [], furnace_px: [], furnace_nx: []
  };

  for (let x = 0; x < CHUNK_SIZE; x++) {
    for (let z = 0; z < CHUNK_SIZE; z++) {
      const worldX = x + chunkX * CHUNK_SIZE;
      const worldZ = z + chunkZ * CHUNK_SIZE;

      for (let y = 0; y <= 35; y++) {
        const key = getBlockKey(worldX, y, worldZ);

        if (worldBlocks.has(key)) {
          const type = blockTypesMap.get(key) || 'stone';
          if (type === 'torch') {
            addTorchVisual(worldX, y, worldZ);
          } else if (type === 'crafting_table' || type === 'furnace') {
            const facing = blockFacingMap.get(key) || 'pz';
            const bucketKey = `${type}_${facing}`;
            if (blocksData[bucketKey]) {
              blocksData[bucketKey].push(new THREE.Vector3(worldX, y, worldZ));
            }
          } else if (type === 'water') {
            const hasExposedWater =
              !isWaterBlock(worldX, y + 1, worldZ) && !isBlockOccluding(worldX, y + 1, worldZ) ||
              !isWaterBlock(worldX + 1, y, worldZ) && !isBlockOccluding(worldX + 1, y, worldZ) ||
              !isWaterBlock(worldX - 1, y, worldZ) && !isBlockOccluding(worldX - 1, y, worldZ) ||
              !isWaterBlock(worldX, y, worldZ + 1) && !isBlockOccluding(worldX, y, worldZ + 1) ||
              !isWaterBlock(worldX, y, worldZ - 1) && !isBlockOccluding(worldX, y, worldZ - 1);
            if (hasExposedWater) {
              const lvl = waterLevelMap.get(key) ?? 0;
              blocksData.water.push({ pos: new THREE.Vector3(worldX, y, worldZ), lvl });
            }
          } else if (blocksData[type] && hasAnyExposedFace(worldX, y, worldZ, type)) {
            blocksData[type].push(new THREE.Vector3(worldX, y, worldZ));
          }
        }
      }
    }
  }

  const chunkGroup = new THREE.Group();
  const dummy = new THREE.Object3D();

  for (const [bucketKey, positions] of Object.entries(blocksData)) {
    if (positions.length === 0) continue;

    let mat = blockMaterials[bucketKey];
    if (!mat) {
      const parts = bucketKey.split('_');
      const facing = parts.pop();
      const baseType = parts.join('_');
      mat = getOrientedBlockMaterial(baseType, facing);
    }

    const instancedMesh = new THREE.InstancedMesh(
      _sharedBlockBoxGeo,
      mat,
      positions.length
    );

    const purePositions = [];
    for (let i = 0; i < positions.length; i++) {
      const entry = positions[i];
      if (bucketKey === 'water' && entry.pos) {
        const lvl = entry.lvl;
        const h = lvl === 8 ? 1.0 : Math.max(0.125, (14 - lvl * 1.75) / 16);
        dummy.scale.set(1, h, 1);
        dummy.position.set(entry.pos.x, entry.pos.y - (1 - h) * 0.5, entry.pos.z);
        purePositions.push(entry.pos);
      } else {
        dummy.scale.set(1, 1, 1);
        dummy.position.set(entry.x, entry.y, entry.z);
        purePositions.push(entry);
      }
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    instancedMesh.userData.blockPositions = purePositions;
    instancedMesh.userData.lightingBaked = false;
    chunkGroup.add(instancedMesh);
  }

  applyBlockLightingToChunk(chunkGroup);
  loadedChunks.set(chunkKey, chunkGroup);
  scene.add(chunkGroup);
}
