import { useState, useEffect } from 'react';
import PDFUploader from './components/PDFUploader';
import './App.css';

function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Load theme preference from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.body.classList.add('dark-mode');
    }
  }, []);

  // Toggle dark/light mode
  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>PDF to Image Converter</h1>
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {isDarkMode ? '☀️' : '🌙'}
        </button>
      </header>

      <main className="app-main">
        <PDFUploader />
      </main>

      <footer className="app-footer">
        <p>Works offline • Install as PWA • Convert PDFs to images</p>
      </footer>
    </div>
  );
}

export default App;
