import { useState, useRef, useCallback } from 'react';
import { convertPDFToImages } from '../utils/converter';
import { saveToIndexedDB, getFromIndexedDB } from '../utils/storage';
import './PDFUploader.css';

function PDFUploader() {
  const [pdfFile, setPdfFile] = useState(null);
  const [images, setImages] = useState([]);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [imageFormat, setImageFormat] = useState('png');
  const [quality, setQuality] = useState(0.9);
  const [recentFiles, setRecentFiles] = useState([]);
  const fileInputRef = useRef(null);

  // Load recent files on component mount
  useState(() => {
    const loadRecentFiles = async () => {
      try {
        const files = await getFromIndexedDB('recentFiles');
        setRecentFiles(files || []);
      } catch (error) {
        console.error('Error loading recent files:', error);
      }
    };
    loadRecentFiles();
  }, []);

  // Handle file selection
  const handleFileSelect = useCallback((file) => {
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setImages([]);
      setProgress(0);
    } else {
      alert('Please select a valid PDF file.');
    }
  }, []);

  // Handle drag and drop
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  // Handle file input change
  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    handleFileSelect(file);
  };

  // Convert PDF to images
  const handleConvert = async () => {
    if (!pdfFile) return;

    setIsConverting(true);
    setProgress(0);

    try {
      const convertedImages = await convertPDFToImages(
        pdfFile,
        imageFormat,
        quality,
        (progressValue) => setProgress(progressValue)
      );

      setImages(convertedImages);

      // Save to recent files
      const fileData = {
        name: pdfFile.name,
        size: pdfFile.size,
        lastModified: Date.now(),
        images: convertedImages
      };

      const updatedRecentFiles = [fileData, ...recentFiles.slice(0, 4)]; // Keep last 5
      setRecentFiles(updatedRecentFiles);
      await saveToIndexedDB('recentFiles', updatedRecentFiles);

    } catch (error) {
      console.error('Conversion error:', error);
      alert('Error converting PDF. Please try again.');
    } finally {
      setIsConverting(false);
    }
  };

  // Download single image
  const downloadImage = (imageData, pageNumber) => {
    const link = document.createElement('a');
    link.href = imageData;
    link.download = `${pdfFile.name.replace('.pdf', '')}_page_${pageNumber + 1}.${imageFormat}`;
    link.click();
  };

  // Download all images as ZIP
  const downloadAllAsZip = async () => {
    if (images.length === 0) return;

    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      images.forEach((imageData, index) => {
        const base64Data = imageData.split(',')[1];
        zip.file(`${pdfFile.name.replace('.pdf', '')}_page_${index + 1}.${imageFormat}`, base64Data, { base64: true });
      });

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(zipBlob);
      link.download = `${pdfFile.name.replace('.pdf', '')}_images.zip`;
      link.click();
    } catch (error) {
      console.error('Error creating ZIP:', error);
      alert('Error creating ZIP file. Please try downloading individual images.');
    }
  };

  // Load recent file
  const loadRecentFile = (fileData) => {
    setImages(fileData.images);
    setPdfFile({ name: fileData.name, size: fileData.size });
  };

  return (
    <div className="pdf-uploader">
      {/* File Upload Area */}
      <div
        className="upload-area"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileInputChange}
          style={{ display: 'none' }}
        />
        <div className="upload-content">
          <div className="upload-icon">📄</div>
          <h3>Drop your PDF here or click to browse</h3>
          <p>Supports PDF files up to 50MB</p>
          {pdfFile && (
            <div className="file-info">
              <p>Selected: {pdfFile.name}</p>
              <p>Size: {(pdfFile.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          )}
        </div>
      </div>

      {/* Conversion Options */}
      {pdfFile && (
        <div className="conversion-options">
          <div className="option-group">
            <label>
              Format:
              <select value={imageFormat} onChange={(e) => setImageFormat(e.target.value)}>
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
              </select>
            </label>
          </div>

          <div className="option-group">
            <label>
              Quality: {Math.round(quality * 100)}%
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.1"
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
              />
            </label>
          </div>

          <button
            className="convert-btn"
            onClick={handleConvert}
            disabled={isConverting}
          >
            {isConverting ? 'Converting...' : 'Convert to Images'}
          </button>
        </div>
      )}

      {/* Progress Bar */}
      {isConverting && (
        <div className="progress-container">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p>{Math.round(progress)}% complete</p>
        </div>
      )}

      {/* Image Gallery */}
      {images.length > 0 && (
        <div className="image-gallery">
          <div className="gallery-header">
            <h3>Converted Images ({images.length} pages)</h3>
            <button className="download-all-btn" onClick={downloadAllAsZip}>
              Download All as ZIP
            </button>
          </div>

          <div className="images-grid">
            {images.map((imageData, index) => (
              <div key={index} className="image-item">
                <img src={imageData} alt={`Page ${index + 1}`} />
                <div className="image-actions">
                  <button onClick={() => downloadImage(imageData, index)}>
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Files */}
      {recentFiles.length > 0 && (
        <div className="recent-files">
          <h3>Recent Files</h3>
          <div className="recent-files-list">
            {recentFiles.map((file, index) => (
              <div key={index} className="recent-file-item" onClick={() => loadRecentFile(file)}>
                <div className="file-icon">📄</div>
                <div className="file-details">
                  <p className="file-name">{file.name}</p>
                  <p className="file-meta">
                    {(file.size / 1024 / 1024).toFixed(2)} MB • {file.images?.length || 0} pages
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default PDFUploader;