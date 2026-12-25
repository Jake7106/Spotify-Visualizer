import * as THREE from 'three';

function hash(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const sx = THREE.MathUtils.smoothstep(x - ix, 0, 1);
    const sy = THREE.MathUtils.smoothstep(y - iy, 0, 1);
    return THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), sx),
        THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx),
        sy
    );
}

function ridgeNoise(x, y) {
    let total = 0, amplitude = 0.5;
    for (let i = 0; i < 5; i++) {
        total += amplitude * (1 - Math.abs(noise(x, y) * 2 - 1)); // sharp crests
        x *= 2;
        y *= 2;
        amplitude *= 0.5;
    }
    return total;
}

export function createMountains(height, baseColor, peakColor) {
    const width = 140, depth = 14;
    const geometry = new THREE.PlaneGeometry(width, depth, 280, 40);
    geometry.rotateX(-Math.PI / 2);

    const position = geometry.attributes.position;
    const colors = [];
    const base = new THREE.Color(baseColor);
    const peak = new THREE.Color(peakColor);
    const seed = Math.random() * 100; // new mountains on every launch

    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i);
        const localZ = position.getZ(i);

        const edgeFade = Math.cos(localZ / depth * Math.PI); // 0 at front and back
        const valley = 0.35 + 0.65 * THREE.MathUtils.smoothstep(Math.abs(x), 3, 25); // lower in the middle
        const n = ridgeNoise(x * 0.09 + seed, localZ * 0.09 + seed);
        const h = Math.pow(n, 2) * height * edgeFade * valley;

        position.setY(i, h);
        const c = base.clone().lerp(peak, Math.min(h / height, 1));
        colors.push(c.r, c.g, c.b);
    }

    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    // fog: false, otherwise the scene fog hides anything this far away
    const material = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mountains = new THREE.Mesh(geometry, material);
    return mountains;
}

export function recolorMountains(mountains, height, baseColor, peakColor, fogColor) {
    const { position, color } = mountains.geometry.attributes;
    const fog = new THREE.Color(fogColor);
    const base = new THREE.Color(baseColor);
    const peak = new THREE.Color(peakColor);
    const c = new THREE.Color();
    const fogTop = 0.15; // fraction of the height where the fog ends

    for (let i = 0; i < position.count; i++) {
        const t = THREE.MathUtils.clamp(position.getY(i) / height, 0, 1);

        if (t < fogTop) {
            c.copy(fog).lerp(base, t / fogTop);        // fog -> base
        } else {
            c.copy(base).lerp(peak, (t - fogTop) / (1 - fogTop)); // base -> tip
        }

        color.setXYZ(i, c.r, c.g, c.b);
    }

    color.needsUpdate = true;
}