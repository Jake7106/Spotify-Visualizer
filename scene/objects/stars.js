import * as THREE from 'three';

export function createStars() {
    const stars = new THREE.Group();

    for (let group = 0; group < 3; group++) {
        const points = [];

        for (let i = 0; i < 200; i++) {
            const angle = Math.random() * Math.PI * 2;          // direction around you
            const up = THREE.MathUtils.randFloat(0.08, 0.8);    // height, above the horizon
            const flat = Math.sqrt(1 - up * up);                // keeps the point on the dome

            const point = new THREE.Vector3(Math.cos(angle) * flat, up, Math.sin(angle) * flat);
            points.push(point.multiplyScalar(400));             // push it far away
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.PointsMaterial({
            size: 1.5 + group * 0.5,  // in pixels
            sizeAttenuation: false,   // distance doesn't shrink them
            transparent: true,        // needed to change opacity
            depthWrite: false,
            fog: false                // otherwise the haze hides them
        });

        stars.add(new THREE.Points(geometry, material));
    }

    return stars;
}

export function updateStars(stars, t) {
    stars.children.forEach((group, i) => {
        // sin swings between -1 and 1, so opacity stays between 0.25 and 0.95
        group.material.opacity = 0.6 + 0.35 * Math.sin(t * (0.7 + i * 0.4) + i * 2);
    });
}

function createStreakTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');

    // transparent tail to bright head
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(0.7, 'rgba(180, 220, 255, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 1)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 12, canvas.width, 8);

    // bright round head at the tip
    const head = ctx.createRadialGradient(248, 16, 0, 248, 16, 14);
    head.addColorStop(0, 'rgba(255, 255, 255, 1)');
    head.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(248, 16, 14, 0, Math.PI * 2);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function resetShootingStar(star, firstTime = false) {
    // far behind the mountains, high up
    star.position.set(
        THREE.MathUtils.randFloatSpread(200),  // -100 to 100
        THREE.MathUtils.randFloat(30, 70),
        THREE.MathUtils.randFloat(-160, -90)
    );

    // diagonal down to the right or the left
    const heading = (Math.random() < 0.5 ? -Math.PI / 4 : -3 * Math.PI / 4)
        + THREE.MathUtils.randFloatSpread(0.3);
    const speed = THREE.MathUtils.randFloat(45, 80); // units per second

    star.rotation.z = heading; // the bright head is on the +x end, so it leads
    star.userData.velocity = new THREE.Vector3(
        Math.cos(heading) * speed,
        Math.sin(heading) * speed,
        0
    );
    star.userData.life = 0;
    star.userData.maxLife = THREE.MathUtils.randFloat(0.8, 1.6); // seconds
    star.userData.delay = firstTime
        ? THREE.MathUtils.randFloat(1, 8)    // wait before the first one
        : THREE.MathUtils.randFloat(3, 12);  // gap between streaks
    star.visible = false;
}

export function createShootingStars() {
    const group = new THREE.Group();
    const texture = createStreakTexture();

    for (let i = 0; i < 5; i++) {
        const star = new THREE.Mesh(
            new THREE.PlaneGeometry(14, 0.7),
            new THREE.MeshBasicMaterial({
                map: texture,
                transparent: true,
                blending: THREE.AdditiveBlending, // glows against the dark sky
                depthWrite: false,
                side: THREE.DoubleSide,
                fog: false
            })
        );
        resetShootingStar(star, true);
        group.add(star);
    }

    return group;
}

let lastTime = 0;

export function updateShootingStars(group, t) {
    // seconds since the last frame, capped so a paused window doesn't jump
    const dt = Math.min(t - lastTime, 0.1);
    lastTime = t;

    group.children.forEach((star) => {
        const data = star.userData;

        if (data.delay > 0) {
            data.delay -= dt;
            return;
        }

        star.visible = true;
        star.position.addScaledVector(data.velocity, dt);
        data.life += dt;

        // fade in and out over its lifetime
        const progress = Math.min(data.life / data.maxLife, 1);
        star.material.opacity = Math.sin(progress * Math.PI);

        if (progress >= 1) resetShootingStar(star);
    });
}
