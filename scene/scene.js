import * as THREE from 'three';

import { EffectComposer } from '../node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../node_modules/three/examples/jsm/postprocessing/OutputPass.js';

import { createLighting } from './lighting.js';
import { createMountains, recolorMountains } from './objects/mountains.js';
import { createAlbumArt, createHalo, showPendingArt } from './objects/album.js';
import { getDominantColor, adjustLightness } from './color.js';
import { createDust, updateDust } from './objects/dust.js';
import { createWater } from './objects/water.js';
import { createSky, paintSky } from './objects/sky.js';
import { createStars, updateStars, createShootingStars, updateShootingStars } from './objects/stars.js';
import { createMonoliths, updateMonoliths } from './objects/monolith.js';

const default_background = 0x080a10;
const cameraFOV = 55;
let hex = default_background;

let floor_color = 0x101722;

let mountain_close_base = 0x080a10;
let mountain_close_tip = 0x2b4066;

let mountain_far_base = 0x080a10;
let mountain_far_tip = 0x2b4066;

let albumSize = 2;
let albumHeight = 1.7;

const fadeDuration = 1500;
let fadeStart = null;

let rippleSpeed = 0.1;

let fogAmount = 0.01;
let fogHue = 0.05;
let fogSaturation = 0.1;
let fogLightness = 0.15;

const spinDuration = 1800; // milliseconds
let spinStart = null;      // null = not spinning
let swapped = false;

let bloomIntensity = 0.01
let bloomThreshold = 0.5
let bloomSpread = 0.6

// Scene, Camera, and Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(default_background);

const camera = new THREE.PerspectiveCamera(cameraFOV, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1.4, 6);
camera.lookAt(0, 1.6, 0);

const renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById('three-background'),
    antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, target);
composer.setPixelRatio(renderer.getPixelRatio());
composer.setSize(window.innerWidth, window.innerHeight);

// Bloom
composer.addPass(new RenderPass(scene, camera)); 
composer.addPass(new UnrealBloomPass(            
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    bloomIntensity,  // strength: how intense
    bloomSpread,  // radius: how far it spreads
    bloomThreshold  // threshold: how bright something must be to glow
));
composer.addPass(new OutputPass());             

// Lighting
const ambientLight = createLighting();
scene.add(ambientLight);

// Sky
const sky = createSky();
scene.add(sky);

// Stars
const stars = createStars();
scene.add(stars);
const shootingStars = createShootingStars();
scene.add(shootingStars);

// Mountains
let backMountains = createMountains(15, mountain_far_base, mountain_far_tip); // close
scene.add(backMountains);
backMountains.position.set(0, 0, -45);

let frontMountains = createMountains(8, mountain_close_base, mountain_close_tip); // far
scene.add(frontMountains);
frontMountains.position.set(0, 0, -28);

// Album Art
let currentArtUrl = null;
const albumArt = createAlbumArt(albumSize, albumHeight)
scene.add(albumArt);

const halo = createHalo();
scene.add(halo);

// Dust
const dust = createDust();
scene.add(dust);

// Monolith
const monoliths = createMonoliths();
scene.add(monoliths);

// Water
const water = createWater();
scene.add(water);
water.rotation.x = -Math.PI / 2;
water.position.set(0, 0.01, -95);
water.material.fragmentShader = water.material.fragmentShader.replace(
    'float rf0 = 0.02;',
    'float rf0 = 0.4;' // 0 to 1, higher = more mirror-like
);
 
// Fog 
scene.fog = new THREE.FogExp2(default_background, fogAmount);

// Makes a palette of all colors and applies it to their respective meshes
const makePalette = (values) =>
    Object.fromEntries(Object.entries(values).map(([k, v]) => [k, new THREE.Color(v)]));

// The colors shown before any album loads
const defaultColors = {
    floor: floor_color,
    frontBase: mountain_close_base,
    frontTip: mountain_close_tip,
    backBase: mountain_far_base,
    backTip: mountain_far_tip,
    fog: default_background
};

const current = makePalette(defaultColors);

let from, to;

let colorsEnabled = true; // 1 turns this off, 2 turns it back on
let lastHex = null;       // dominant color of the latest cover

// Colors derived from an album's dominant color
function albumColors(hex) {
    return {
        floor: adjustLightness(hex, -0.08),
        frontBase: hex,
        frontTip: adjustLightness(hex, 0.35),
        backBase: adjustLightness(hex, -0.25),
        backTip: adjustLightness(hex, -0.05),
        fog: adjustLightness(hex, -0.2)
    };
}

// Starts a fade from whatever is showing now to the given colors
function fadeTo(values) {
    from = makePalette(current);
    to = makePalette(values);
    fadeStart = performance.now();
}

// 1 = default colors only, 2 = colors follow the album again
window.addEventListener('keydown', (e) => {
    if (e.repeat) return;

    if (e.key === '1') {
        colorsEnabled = false;
        fadeTo(defaultColors);
    } else if (e.key === '2') {
        colorsEnabled = true;
        if (lastHex) fadeTo(albumColors(lastHex)); // catch up to the current cover
    }
});

function applyPalette() {
    recolorMountains(frontMountains, 5, current.frontBase, current.frontTip, current.fog);
    recolorMountains(backMountains, 5, current.backBase, current.backTip, current.fog);
    water.material.uniforms['waterColor'].value.copy(current.floor);

    const haze = current.fog.clone().offsetHSL(fogHue, fogSaturation, fogLightness);
    scene.fog.color.copy(haze);
    paintSky(sky, haze, new THREE.Color(0x000000));
    halo.material.color.copy(current.frontTip);
    monoliths.userData.material.color.copy(current.frontTip);
    albumArt.userData.edge.color.copy(current.frontTip);
}

// Updates on animate to transition from previous hex to new hex
function updateFade() {
    if (fadeStart === null) return;

    const t = Math.min((performance.now() - fadeStart) / fadeDuration, 1);
    const eased = THREE.MathUtils.smoothstep(t, 0, 1);

    for (const key in current) {
        current[key].lerpColors(from[key], to[key], eased);
    }
    applyPalette();

    if (t === 1) fadeStart = null;
}

applyPalette(); // so the first fade starts from what's on screen

// Updates all colors on album art change
window.updateColor = (url) => {
    if (url === currentArtUrl) return;
    currentArtUrl = url;

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
        if (url !== currentArtUrl) return;

        hex = getDominantColor(img);
        lastHex = hex; // remembered even while colors are off

        if (colorsEnabled) fadeTo(albumColors(hex));
    };

    img.onerror = () => {
        currentArtUrl = null; 
    };

    img.src = url;
}

// Main loop
function animate(time = 0) {
    requestAnimationFrame(animate);
    const t = time * 0.001;

    albumArt.position.y = albumHeight
    + Math.sin(t * 0.9) * 0.08
    + Math.sin(t * 1.7 + 1.3) * 0.02;

    albumArt.rotation.y = Math.sin(t * 0.35) * 0.35 + Math.sin(t * 0.83 + 2.1) * 0.07; // yaw
    albumArt.rotation.x = Math.sin(t * 0.53 + 1.3) * 0.05; // pitch
    albumArt.rotation.z = Math.sin(t * 0.41 + 2.1) * 0.03; // roll

    updateDust(dust, time * 0.001);
    water.material.uniforms['time'].value = t * rippleSpeed;

    halo.visible = albumArt.visible;
    halo.position.set(0, albumArt.position.y, -0.4);
    
    updateShootingStars(shootingStars, t);
    updateStars(stars, t);
    updateMonoliths(monoliths, t);
    updateFade();

    if (spinStart === null && albumArt.userData.pending) {
        spinStart = performance.now();
        swapped = false;
    }

    if (spinStart !== null) {
        const p = Math.min((performance.now() - spinStart) / spinDuration, 1);
        const turn = THREE.MathUtils.smootherstep(p, 0, 1);

        albumArt.position.y -= Math.sin(p * Math.PI) * 0.35;
        albumArt.rotation.y += turn * Math.PI * 2;

        // halfway round, the black back faces you
        if (!swapped && p >= 0.5) {
            showPendingArt();
            swapped = true;
        }

        if (p === 1) spinStart = null;
    }
    composer.render();
}
animate();

// Handle Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// Render
renderer.render(scene, camera);