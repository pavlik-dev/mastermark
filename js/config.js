// MAKE exif tag : logo URL
const makers = {
    "SONY": ["Sony", "logos/Sony.svg"],
    "NIKON CORPORATION": ["Nikon", "logos/Nikon.svg"],
    "NIKON": ["Nikon", "logos/Nikon.svg"],
    "HASSELBLAD": ["Hasselblad", "logos/Hasselblad.svg"]
}

const config = {
    usePalette: true, // whether to use the image palette for styling the bottom bar and text
    blackBg: false, // whether to use a pure black background for the bottom bar (only if not using palette)
    showLogo: true, // whether to show the camera brand logo (if recognized in EXIF data)
    showMaker: false, // whether to show the camera maker (brand) in text (in addition to the model)
    dateTimeFormat: 'YYYY-MM-DD HH:mm', // format for displaying date/time (using dayjs formatting)
}