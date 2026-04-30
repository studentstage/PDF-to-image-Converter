import * as pdfjsLib from 'pdfjs-dist';

// Set the worker source for pdfjs
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

/**
 * Convert a PDF file to an array of image data URLs
 * @param {File} pdfFile - The PDF file to convert
 * @param {string} format - Image format ('png' or 'jpg')
 * @param {number} quality - Image quality (0.1 to 1.0)
 * @param {function} onProgress - Progress callback function
 * @returns {Promise<string[]>} Array of image data URLs
 */
export async function convertPDFToImages(pdfFile, format = 'png', quality = 0.9, onProgress = null) {
  try {
    // Load the PDF document
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    const numPages = pdf.numPages;
    const images = [];

    // Convert each page to an image
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      try {
        // Get the page
        const page = await pdf.getPage(pageNum);

        // Set up canvas for rendering
        const viewport = page.getViewport({ scale: 2.0 }); // Scale for higher quality
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Render the page to canvas
        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        await page.render(renderContext).promise;

        // Convert canvas to image data URL
        const imageDataUrl = canvas.toDataURL(`image/${format}`, quality);
        images.push(imageDataUrl);

        // Update progress
        if (onProgress) {
          onProgress((pageNum / numPages) * 100);
        }

      } catch (pageError) {
        console.error(`Error converting page ${pageNum}:`, pageError);
        // Continue with other pages even if one fails
      }
    }

    return images;

  } catch (error) {
    console.error('Error converting PDF:', error);
    throw new Error('Failed to convert PDF. Please check if the file is valid.');
  }
}

/**
 * Get PDF metadata (page count, etc.)
 * @param {File} pdfFile - The PDF file
 * @returns {Promise<{pageCount: number, title?: string}>}
 */
export async function getPDFMetadata(pdfFile) {
  try {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    const metadata = await pdf.getMetadata();

    return {
      pageCount: pdf.numPages,
      title: metadata.info?.Title || null,
    };

  } catch (error) {
    console.error('Error getting PDF metadata:', error);
    throw new Error('Failed to read PDF metadata.');
  }
}