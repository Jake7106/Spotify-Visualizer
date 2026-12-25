import * as THREE from 'three';

const radius = 500;

export function createSky() {
    const geometry = new THREE.SphereGeometry(radius, 32, 64);
    const position = geometry.attributes.position;
    const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    geometry.setAttribute('color', colors);

    const material = new THREE.MeshBasicMaterial({
        vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false
    });

    return new THREE.Mesh(geometry, material);
}

export function paintSky(sky, bottom, top) {
    const { position, color } = sky.geometry.attributes;
    const c = new THREE.Color();

    for (let i = 0; i < position.count; i++) {
        // 0 at the horizon, 1 partway up the sky
        const t = THREE.MathUtils.smoothstep(position.getY(i) / radius, 0, 0.9);
        c.copy(bottom).lerp(top, t);
        color.setXYZ(i, c.r, c.g, c.b);
    }

    color.needsUpdate = true;
}