import * as THREE from 'three';

const loader = new THREE.TextureLoader();
let albumMesh = null;
let currentArtworkUrl = null;
const depth = 0.12;

// Creates the album plane and lets script.js send it new artwork
export function createAlbumArt(size, height) {
    albumMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ side: THREE.FrontSide })
    );
    albumMesh.position.set(0, height, 0);
    albumMesh.visible = false; // hidden until the first image loads

    const edge = new THREE.MeshBasicMaterial({ color: 0x2b4066, fog: false });
    const black = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });

    // box face order: right, left, top, bottom, front, back
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, depth),
        [edge, edge, edge, edge, black, black]
    );
    body.position.z = -depth / 2 - 0.002; // just behind the picture
    albumMesh.add(body);
    albumMesh.userData.edge = edge;       // so scene.js can color it

    window.loadAlbumArtwork = loadAlbumArtwork;

    // Artwork that arrived before this module was ready
    if (window.pendingAlbumArtwork) {
        loadAlbumArtwork(window.pendingAlbumArtwork);
        window.pendingAlbumArtwork = null;
    }

    return albumMesh;
}

export function createHalo() {
    // Draw the glow: solid in the middle, clear at the edge
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.3)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);

    const material = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas), // use the drawing as a texture
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending, // adds light to what's behind it
        depthWrite: false,                // won't block objects behind it
        fog: false
    });

    return new THREE.Mesh(new THREE.PlaneGeometry(5, 5), material);
}

// Downloads the image and puts it on the plane
function loadAlbumArtwork(url) {
    // script.js calls this every 5 seconds, so skip repeats
    if (url === currentArtworkUrl) return;
    currentArtworkUrl = url;

    loader.load(
        url,
        (texture) => {
            // The song changed again while this image was loading
            if (url !== currentArtworkUrl) {
                texture.dispose();
                return;
            }
            if (!albumMesh.material.map) {
                applyTexture(texture); // first cover: show it now
            } else {
                albumMesh.userData.pending?.dispose(); // drop an older one that never showed
                albumMesh.userData.pending = texture;  // wait for the spin
            }
        },
        undefined,
        (error) => {
            console.error('Could not load album art:', error);
            if (url === currentArtworkUrl) currentArtworkUrl = null; // retry next time
        }
    );
}

// Swaps the old texture for the new one
function applyTexture(texture) {
    texture.colorSpace = THREE.SRGBColorSpace; // keeps colors accurate

    albumMesh.material.map?.dispose();
    albumMesh.material.map = texture;
    albumMesh.material.needsUpdate = true;
    albumMesh.visible = true;
}

export function showPendingArt() {
    if (!albumMesh.userData.pending) return;
    applyTexture(albumMesh.userData.pending);
    albumMesh.userData.pending = null;
}