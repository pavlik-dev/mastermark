async function getPalette() {
    return Vibrant.from(images.lowRes.toDataURL())
        .getPalette();
}

const imageLoader = document.getElementById('imageLoader');
const canvas = document.getElementById('imageCanvas');
const ctx = canvas.getContext('2d');
const loadingSpinner = document.getElementById('loadingSpinner');

var metadata = {};
var tags = {};

var variables = {
    extraHeight: null,
    fontSize: null,
    lineHeight: null,
    textBegin: null,
    centerHPadding: null,
    centerVPadding: null,
    logoSize: null,
    logoXStart: null,
    logo: null,
}

var color = {
    background: null,
    tooDark: false,
    barHex: null,
    textHex: null,
    lineHex: null,
};

const images = {
    lowRes: null, // Used for palette extraction
    fullHD: null, // Used for display and export
    original: null // Used for full-size export
}

async function calculateColors() {
    const palette = await getPalette();
    hsl = palette.Vibrant.getHsl();
    hsl[2] = .75
    tooDarkForBlackText = isTooDarkForBlackText(...palette.Vibrant.getRgb());
    color.background = hsl;
    color.tooDark = tooDarkForBlackText;
    color.barHex = hslToHex(...hsl);

    hsl[2] = tooDarkForBlackText ? 0.85 : 0.15
    color.textHex = hslToHex(...hsl);
    console.log(color.textHex);

    hsl[2] = tooDarkForBlackText ? 0.65 : 0.15
    color.lineHex = hslToHex(...hsl);
    console.log(color.lineHex);
}

function getMetadata() {
    metadata = {
        camera: shouldShowMaker() ? showMaker() : (tags.Model ? tags.Model.description : 'Unknown Camera'),
        aperture: tags.FNumber ? `ƒ${tags.FNumber.description.replace(/^f/, '')}` : 'Unknown Aperture',
        shutterSpeed: tags.ExposureTime ? `${tags.ExposureTime.description}s` : 'Unknown Shutter Speed',
        iso: tags.ISOSpeedRatings ? `ISO ${tags.ISOSpeedRatings.description}` : 'Unknown ISO',
        focalLength: tags.FocalLength ? tags.FocalLength.description : 'Unknown Focal Length',
        dateTime: tags.DateTimeOriginal ? dayjs(parseExifDate(tags.DateTimeOriginal.description)).format(config.dateTimeFormat)
            : 'Unknown Date/Time'
    };
}

function calculateSizes() {
    variables.extraHeight = {
        FullHD: Math.round(images.fullHD.height * 0.15),
        Original: Math.round(images.original.height * 0.15)
    };
    variables.fontSize = {
        FullHD: variables.extraHeight.FullHD * 0.245,
        Original: variables.extraHeight.Original * 0.245
    };
    variables.lineHeight = {
        FullHD: variables.fontSize.FullHD * 1.25,
        Original: variables.fontSize.Original * 1.25
    };
    variables.textBegin = {
        FullHD: images.fullHD.height + (variables.extraHeight.FullHD / 2) - (variables.lineHeight.FullHD / 2),
        Original: images.original.height + (variables.extraHeight.Original / 2) - (variables.lineHeight.Original / 2)
    };

    variables.centerHPadding = {
        FullHD: images.fullHD.width * 0.018,
        Original: images.original.width * 0.018
    };
    variables.centerVPadding = {
        FullHD: variables.extraHeight.FullHD * 0.82,
        Original: variables.extraHeight.Original * 0.82
    };

    variables.logoSize = {
        FullHD: variables.extraHeight.FullHD * 0.653,
        Original: variables.extraHeight.Original * 0.653
    };

    variables.logoXStart = {
        FullHD: images.fullHD.width * 0.03,
        Original: images.original.width * 0.03
    };
    variables.logoYStart = {
        FullHD: images.fullHD.height + (variables.extraHeight.FullHD / 2) - (variables.logoSize.FullHD / 2),
        Original: images.original.height + (variables.extraHeight.Original / 2) - (variables.logoSize.Original / 2)
    };
}

function getSizes(fullSize = false) {
    // repack the variables to only have FullHD or Original based on the fullSize parameter for easier access later
    const h = {}
    for (const key in variables) {
        console.log(key, variables[key]);
        h[key] = variables[key][fullSize ? 'Original' : 'FullHD'];
    }
    return h;

}

async function loadLogo() {
    if (!tags.Make) {
        console.log('No maker tag found in EXIF data. No logo will be displayed.');
        return;
    }
    else if (makers[tags.Make.description.toUpperCase()] == undefined) {
        console.log(`Maker logo not found for ${tags.Make.description.toUpperCase()} camera make. No logo will be displayed.`);
        return;
    }
    else {
        variables.logo = await loadImage(makers[tags.Make.description.toUpperCase()][1]);
    }
}

// Process the image so that when user changes settings, we can quickly redraw without needing to reprocess the image
async function initVariables(fullSize = false) {
    const workingWith = (fullSize ? images.original : images.fullHD)
    if (workingWith === null)
        return;

    await calculateColors();
    getMetadata();
    calculateSizes();
    await loadLogo();

    // draw the image
    ctx.drawImage(workingWith, 0, 0);
}

function prepareFullHDCanvas() {
    if (variables.extraHeight === null)
    {
        initVariables().then(prepareFullHDCanvas);
        return;
    }
    canvas.width = images.fullHD.width;
    canvas.height = images.fullHD.height + (variables.extraHeight.FullHD || 0);
}

function imageLoad() {
    loadingSpinner.classList.add('active');
    initVariables(false).then(() => {
        return imageLoadAsync(false, canvas, ctx);
    }).finally(() => loadingSpinner.classList.remove('active'));
}

const showMaker = () => makers[tags.Make.description.toUpperCase()][0] + " " + tags.Model.description;
const shouldShowMaker = () => (config.showMaker &&
    tags.Make &&
    tags.Make.description &&
    makers[tags.Make.description.toUpperCase()]);

async function imageLoadAsync(fullSize = false, canvasEl = canvas, ctxEl = ctx) {
    await document.fonts.ready;
    const workingWith = (fullSize ? images.original : images.fullHD)
    const _variables = getSizes(fullSize);
    console.log(_variables)

    ctxEl.fillStyle = config.usePalette ? color.barHex : (config.blackBg ? '#000000' : '#ffffff');
    ctxEl.fillRect(0, workingWith.height, workingWith.width, _variables.extraHeight);

    // draw a middle line
    ctxEl.strokeStyle = config.usePalette ? color.lineHex : (config.blackBg ? '#ffffff' : '#000000');
    ctxEl.lineWidth = workingWith.width * 0.0006;
    ctxEl.beginPath();
    ctxEl.moveTo(workingWith.width / 2, workingWith.height + (_variables.extraHeight - _variables.centerVPadding));
    ctxEl.lineTo(workingWith.width / 2, workingWith.height + _variables.centerVPadding);
    ctxEl.stroke();

    ctxEl.fillStyle = config.usePalette ? color.textHex : (config.blackBg ? '#ffffff' : '#000000');
    ctxEl.textBaseline = 'middle';
    ctxEl.textAlign = 'right';
    ctxEl.font = `500 ${_variables.fontSize}px "Google Sans"`;
    ctxEl.fillText(metadata.camera, workingWith.width / 2 - _variables.centerHPadding, _variables.textBegin);
    ctxEl.font = `300 ${_variables.fontSize}px "Google Sans"`;
    ctxEl.fillText(metadata.aperture + " · " + metadata.shutterSpeed + " · " + metadata.iso, workingWith.width / 2 - _variables.centerHPadding, _variables.textBegin + _variables.lineHeight);

    ctxEl.textAlign = 'left';
    ctxEl.fillText(metadata.focalLength, workingWith.width / 2 + _variables.centerHPadding, _variables.textBegin);
    ctxEl.fillText(metadata.dateTime, workingWith.width / 2 + _variables.centerHPadding, _variables.textBegin + _variables.lineHeight);

    // load a logo
    if (!config.showLogo || !variables.logo) return;
    console.log(config.showLogo, variables.logo);
    ctxEl.drawImage(variables.logo, _variables.logoXStart, _variables.logoYStart, _variables.logoSize, _variables.logoSize);
}

function makeFullHD() {
    const res = [images.original.width, images.original.height];
    const fullHDres = calculateFullHD(...res);

    const canvasHD = document.createElement('canvas');
    canvasHD.width = fullHDres[0];
    canvasHD.height = fullHDres[1];

    const ctxHD = canvasHD.getContext('2d');
    ctxHD.drawImage(images.original, 0, 0, fullHDres[0], fullHDres[1]);

    images.fullHD = canvasHD;
}

function makeLowRes() {
    const canvasLR = document.createElement('canvas');
    canvasLR.width = 100;
    canvasLR.height = 100;

    const ctxLR = canvasLR.getContext('2d');
    ctxLR.drawImage(images.original, 0, 0, 100, 100);

    images.lowRes = canvasLR;
}

function readerLoadFullHD(event) {
    img = new Image();
    img.onload = () => { makeFullHD().then(() => imageLoad()) };
    img.src = event.target.result;
}

function handleFiles(files) {
    if (!files || !files[0]) return;
    metadata = {};
    const file = files[0];

    // 1. Read EXIF directly from the file (much faster than reading a DataURL)
    ExifReader.load(file).then((_tags) => {
        tags = _tags;

        // 2. Load image using an Object URL instead of FileReader Data URL
        const objectURL = URL.createObjectURL(file);

        images.original = new Image();
        images.original.onload = () => {
            makeLowRes();
            makeFullHD()
            prepareFullHDCanvas();
            loadingSpinner.classList.add('active');
            initVariables(false).then(() => {
                imageLoadAsync(false, canvas, ctx).then(() => {
                    loadingSpinner.classList.remove('active');
                });
            })
            // Clean up memory once loaded
            URL.revokeObjectURL(objectURL);
        };
        images.original.src = objectURL;

    }).catch((err) => {
        console.error('Error reading EXIF data:', err);
    });
}

function handleImage(e) {
    handleFiles(e.target.files);
}

canvas.addEventListener('dragover', (event) => {
    event.preventDefault();
    canvas.classList.add('dragover');
});

canvas.addEventListener('dragleave', () => {
    canvas.classList.remove('dragover');
});

canvas.addEventListener('drop', (event) => {
    event.preventDefault();
    canvas.classList.remove('dragover');
    if (event.dataTransfer && event.dataTransfer.files) {
        handleFiles(event.dataTransfer.files);
    }
});

async function exportImage(fullSize = false) {
    if (fullSize) {
        const exportCanvas = document.createElement('canvas');
        const exportCtx = exportCanvas.getContext('2d');
        exportCanvas.width = images.original.width;
        exportCanvas.height = images.original.height + variables.extraHeight.Original;

        exportCtx.drawImage(images.original, 0, 0);

        await imageLoadAsync(true, exportCanvas, exportCtx);

        // Changed: Use toBlob for blob URL
        const blob = await new Promise(resolve => exportCanvas.toBlob(resolve, 'image/jpeg', 0.93));
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.download = 'exported_image_full_size.jpg';
        link.href = url;
        link.click();

        URL.revokeObjectURL(url);  // Clean up
        return;
    }
    // Changed: Use toBlob for blob URL
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.download = 'exported_image_full_hd.jpg';
    link.href = url;
    link.click();

    URL.revokeObjectURL(url);  // Clean up
}

imageLoader.addEventListener('change', handleImage, false);

// load a demo image on page load
window.addEventListener('load', () => {
    const demoImageURL = 'demo.jpg';
    fetch(demoImageURL)
        .then(response => response.blob())
        .then(blob => {
            const file = new File([blob], 'demo.jpg', { type: blob.type });
            handleFiles([file]);
        })
        .catch(error => console.error('Error loading demo image:', error));
});