import * as THREE from 'three';

function createBeamMaterial(color) {
    return new THREE.ShaderMaterial({
        uniforms: {
            color: { value: color },   // shared with the slab, so it still follows the album
            opacity: { value: 0.5 }
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec2 vUv;

            void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
                vViewDir = normalize(-viewPos.xyz);
                gl_Position = projectionMatrix * viewPos;
            }
        `,
        fragmentShader: `
            uniform vec3 color;
            uniform float opacity;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec2 vUv;

            void main() {
                // 1 where the beam faces you, 0 at its side edges
                float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
                float sides = pow(facing, 1.5);              // higher = softer edges

                // 0 at both ends, 1 in the middle
                float length = 1.0 - abs(vUv.y * 2.0 - 1.0);
                length = smoothstep(0.0, 0.5, length);

                gl_FragColor = vec4(color, opacity * sides * length);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false
    });
}

export function createMonoliths() {
    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial();

    // Slabs: [x = left/right, y = up, z = depth, height]
    const slabs = [[-17, 9, -36, 6], [-23, 6, -38, 3], [19, 8, -38, 4.5]];

    for (const [x, y, z, h] of slabs) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(h * 0.25, h, h * 0.25), material);
        slab.position.set(x, y, z);
        slab.userData = { y, isSlab: true }; // notes for the animation
        group.add(slab);

        // top radius, bottom radius, length, sides, segments, open ends
        const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(h * 0.06, h * 0.06, 60, 16, 1, true),
            createBeamMaterial(material.color) // own material, so it fades on its own
        );
        beam.visible = false;
        slab.add(beam); // centred, so it goes out the top and bottom

        slab.userData.beam = beam;
        slab.userData.on = false;
        slab.userData.switchedAt = -10;               // no fade at startup
        slab.userData.nextSwitch = Math.random() * 6; // first activation
    }

    group.userData.material = material;
    return group;
}

export function updateMonoliths(group, t) {
    group.children.forEach((shape, i) => {
        // gentle bobbing; "+ i * 1.7" keeps them out of step
        shape.position.y = shape.userData.y + Math.sin(t * 0.25 + i * 1.7) * 0.5;

        if (shape.userData.isSlab) {
            shape.rotation.y = t * 0.08 + i;
            updateBeam(shape, t);
        } else {
            shape.rotation.x = Math.sin(t * 0.11 + i) * 0.35;
            shape.rotation.y = Math.sin(t * 0.08 + i * 2) * 0.5;
        }
    });
}

function updateBeam(slab, t) {
    const data = slab.userData;
    const fadeTime = 1.5; // seconds to turn on or off

    if (t >= data.nextSwitch) {
        data.on = !data.on;
        data.switchedAt = t;
        // on for 4–10 seconds, off for 3–12
        data.nextSwitch = t + (data.on
            ? THREE.MathUtils.randFloat(4, 10)
            : THREE.MathUtils.randFloat(3, 12));
    }

    const p = THREE.MathUtils.smoothstep((t - data.switchedAt) / fadeTime, 0, 1);
    const level = data.on ? p : 1 - p; // 0 = off, 1 = fully on

    data.beam.visible = level > 0;
    data.beam.material.uniforms.opacity.value = level * 0.5;
    data.beam.scale.set(level, 1, level); // widens as it powers up
}