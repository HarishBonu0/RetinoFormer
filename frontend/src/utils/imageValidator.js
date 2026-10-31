/**
 * Retinal Fundus Image Validation Engine
 * Validates file integrity, dimensions, aspect ratio, and retinal spectral characteristics.
 * Rejects non-fundus images (e.g. human portraits/faces, animals, landscapes, documents, cartoons).
 */

export async function validateFundusImage(file, imgElement = null) {
  if (!file) {
    return { isValid: false, message: 'No file provided.' };
  }

  // 1. File Format Validation
  const validMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (file.type && !validMimeTypes.includes(file.type.toLowerCase())) {
    return {
      isValid: false,
      message: 'Unsupported file format. Please upload a JPG or PNG retinal fundus image.'
    };
  }

  // 2. File Size Validation (minimum 3KB to prevent empty files, maximum 20MB)
  if (file.size < 3072) {
    return {
      isValid: false,
      message: 'File is too small or corrupted (under 3KB). Please upload a valid image.'
    };
  }
  if (file.size > 20 * 1024 * 1024) {
    return {
      isValid: false,
      message: 'File exceeds maximum 20MB limit. Please upload an image under 20MB.'
    };
  }

  // 3. Load Image to Inspect Dimensions & Visual Spectral Distribution
  try {
    const img = imgElement || await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('Failed to decode image data. File may be corrupted.'));
        i.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.readAsDataURL(file);
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    // Minimum resolution check
    if (width < 120 || height < 120) {
      return {
        isValid: false,
        message: `Image resolution too small (${width}x${height}). Retinal microvascular analysis requires at least 120x120 pixels.`
      };
    }

    // Aspect ratio check: fundus photographs are circular or near-square
    const aspect = Math.max(width, height) / Math.max(Math.min(width, height), 1);
    if (aspect > 2.2) {
      return {
        isValid: false,
        message: `Extreme aspect ratio (${aspect.toFixed(1)}:1). Retinal fundus photographs are circular or square-frame (1:1 to 4:3).`
      };
    }

    // 4. Spectral Color Profile & Retinal Biometrics Check via Offscreen Canvas
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      const sampleSize = 64;
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      if (ctx) {
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const imgData = ctx.getImageData(0, 0, sampleSize, sampleSize);
        const data = imgData.data;

        let totalR = 0, totalG = 0, totalB = 0;
        let validPixels = 0;
        const centerStart = Math.floor(sampleSize * 0.2);
        const centerEnd = Math.floor(sampleSize * 0.8);
        let centerR = 0, centerG = 0, centerB = 0;
        let centerPixels = 0;

        for (let y = 0; y < sampleSize; y++) {
          for (let x = 0; x < sampleSize; x++) {
            const idx = (y * sampleSize + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            totalR += r;
            totalG += g;
            totalB += b;
            validPixels++;

            if (x >= centerStart && x < centerEnd && y >= centerStart && y < centerEnd) {
              centerR += r;
              centerG += g;
              centerB += b;
              centerPixels++;
            }
          }
        }

        const meanR = totalR / validPixels;
        const meanG = totalG / validPixels;
        const meanB = totalB / validPixels;

        const cMeanR = centerR / centerPixels;
        const cMeanG = centerG / centerPixels;
        const cMeanB = centerB / centerPixels;

        // A. Pitch black or completely white / overexposed image
        if (meanR < 12 && meanG < 12 && meanB < 12) {
          return {
            isValid: false,
            message: 'Invalid Image: Image is pitch black with no retinal exposure.'
          };
        }
        if (meanR > 245 && meanG > 245 && meanB > 245) {
          return {
            isValid: false,
            message: 'Invalid Image: Image is completely blank or overexposed.'
          };
        }

        // B. Retinal Fundus Spectral Signature:
        // In retinal fundus photography, choroidal vascularization produces strong red/amber tones.
        // The retinal pigment epithelium (RPE) and melanin heavily absorb blue wavelengths.
        // Natural human portraits, faces, animals, landscapes, and screens have high Blue channel energy.
        const blueToRedRatio = meanB / Math.max(meanR, 1e-4);
        const centerBlueToRed = cMeanB / Math.max(cMeanR, 1e-4);

        if (meanB > 115 || blueToRedRatio > 0.70 || centerBlueToRed > 0.72) {
          return {
            isValid: false,
            message: 'Invalid image input: The uploaded file is not a retinal fundus photograph. Please upload an ophthalmic fundus image showing the retina, optic disc, and blood vessels (not human faces, animals, landscapes, or text).'
          };
        }

        // C. Red Spectrum Dominance
        if (meanR < meanG && meanR < meanB) {
          return {
            isValid: false,
            message: 'Invalid image input: Image lacks the characteristic reddish-amber retinal vascular coloration.'
          };
        }
      }
    }

    return { isValid: true, message: 'Valid retinal fundus photograph' };
  } catch (err) {
    console.warn('Image validation warning:', err.message);
    return {
      isValid: false,
      message: 'Could not decode image. Please ensure the file is a valid JPG or PNG image.'
    };
  }
}

