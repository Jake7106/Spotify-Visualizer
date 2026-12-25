import * as THREE from 'three';

const count = 1500;
const positions = new Float32Array(count * 3);

const velocities = new Float32Array(count * 3);
for (let i = 0; i < count; i++) {
  velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.002;
  velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.0015;
  velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.002;
}

function createDustTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
}

export function createDust() {
    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        positions[i3 + 0] = (Math.random() - 0.5) * 20; // x
        positions[i3 + 1] = Math.random() * 8;          // y
        positions[i3 + 2] = (Math.random() - 0.5) * 20; // z
    }

    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const dustMaterial = new THREE.PointsMaterial({
        color: 0xf5efe6,
        size: 0.03,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        sizeAttenuation: true,
    });

    const dust = new THREE.Points(dustGeometry, dustMaterial);

    dustMaterial.map = createDustTexture();
    dustMaterial.needsUpdate = true;

    return dust;
}

let lastElapsed = 0;

export function updateDust(dust, elapsed) {
  const frames = Math.min(elapsed - lastElapsed, 0.1) * 60;
  lastElapsed = elapsed;
  const pos = dust.geometry.attributes.position;

  for (let i = 0; i < count; i++) {
    let x = pos.getX(i) + (velocities[i * 3] + Math.sin(elapsed * 0.4 + i) * 0.0004) * frames;
    let y = pos.getY(i) + velocities[i * 3 + 1] * frames;
    let z = pos.getZ(i) + (velocities[i * 3 + 2] + Math.cos(elapsed * 0.35 + i) * 0.0004) * frames;

    if (x > 10) x = -10;
    if (x < -10) x = 10;
    if (y > 8) y = 0;
    if (y < 0) y = 8;
    if (z > 10) z = -10;
    if (z < -10) z = 10;

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
}
