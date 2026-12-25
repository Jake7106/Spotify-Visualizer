import * as THREE from 'three';
import { Water } from '../../node_modules/three/examples/jsm/objects/Water.js';

const waterDistortion = 1.0;
const sunColor = 0x223044;

export function createWater() {
    const waterGeometry = new THREE.PlaneGeometry(700, 700);
    const waterNormals = new THREE.TextureLoader().load('./textures/waternormals.jpg', (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
    });

    const water = new Water(waterGeometry, {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals,
    sunDirection: new THREE.Vector3(0.707, 0.707, 0).normalize(),
    sunColor: sunColor,
    waterColor: 0x006994,
    distortionScale: waterDistortion,
    fog: true,
    });

    return water;
}