import * as THREE from 'three';

function rgbToHex(r, g, b) {
    // Clamp values between 0-255, convert to hex, and ensure 2 digits
    const toHex = (c) => Math.min(255, Math.max(0, c)).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

export function getDominantColor(img) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 50;
    canvas.height = 50;
    ctx.drawImage(img, 0, 0, 50, 50);
    const data = ctx.getImageData(0, 0, 50, 50).data;

    const all = {};
    const colorful = {};
    let colorfulPixels = 0;

    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;

        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        const key = rgbToHex(...[r, g, b].map(c => Math.round(c / 24) * 24));
        all[key] = (all[key] || 0) + 1;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const lightness = (max + min) / 510;
        const chroma = max - min;

        // Skip near-black, near-white and greyish pixels
        if (lightness < 0.12 || lightness > 0.88 || chroma < 30) continue;

        // More vivid pixels get a bigger vote
        colorful[key] = (colorful[key] || 0) + chroma / 255;
        colorfulPixels++;
    }

    // Fall back for black-and-white covers (under 5% colorful)
    const counts = colorfulPixels > 125 ? colorful : all;

    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '#000000';
}

export function adjustLightness(hex, amount) {
    const color = new THREE.Color(hex);
    const hsl = color.getHSL({}, THREE.SRGBColorSpace);
    const l = THREE.MathUtils.clamp(hsl.l + amount, 0, 1);
    color.setHSL(hsl.h, hsl.s, l, THREE.SRGBColorSpace);
    return `#${color.getHexString()}`;
}