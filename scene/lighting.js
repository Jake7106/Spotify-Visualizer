import * as THREE from 'three';

export function createLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    return ambientLight;
}