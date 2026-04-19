/**
 * Converts an RGB color value to HSL.
 * @param {number} r - Red (0-255)
 * @param {number} g - Green (0-255)
 * @param {number} b - Blue (0-255)
 * @returns {number[]} [h, s, l]
 */
function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
        h = s = 0; // achromatic (gray)
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }

    return [
        Math.round(h * 360),
        Math.round(s * 100),
        Math.round(l * 100)
    ];
}

/**
 * Converts HSL to RGB Hex.
 * @param {number} h - Hue (0 to 360)
 * @param {number} s - Saturation (0 to 100)
 * @param {number} l - Lightness (0 to 100)
 * @returns {string} #RRGGBB from 0 to 255 (FF)
 */
function hslToHex(h, s, l) {
    h *= 360
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));

    return '#' + ([
        Math.round(255 * f(0)).toString(16).padStart(2, '0'),
        Math.round(255 * f(8)).toString(16).padStart(2, '0'),
        Math.round(255 * f(4)).toString(16).padStart(2, '0')
    ].join(''));
}

function calculateFullHD(width, height) {
    const A = 2073600;
    const xy = width / height;
    const H = Math.sqrt(A / xy)
    return [Math.round(H * xy), Math.round(H)]
}

const loadImage = (url) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = url;
    });
};

function parseExifDate(exifString) {
    // Format: "2023:10:25 14:30:05"
    const b = exifString.split(/\D/);
    // b[0]=year, b[1]=month, b[2]=day, b[3]=hour, b[4]=min, b[5]=sec
    // Note: Month is 0-indexed in JS (January is 0)
    return new Date(b[0], b[1] - 1, b[2], b[3], b[4], b[5]);
}

function getLuminance(r, g, b) {
    let [lr, lg, lb] = [r, g, b].map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function isTooDarkForBlackText(r, g, b) {
    const L_background = getLuminance(r, g, b);
    const L_blackText = 0; // Luminance of pure black

    // Contrast ratio formula: (L1 + 0.05) / (L2 + 0.05)
    const ratio = (L_background + 0.05) / (L_blackText + 0.05);

    // Return true if ratio is less than the WCAG 4.5:1 requirement
    return ratio < 4.5;
}