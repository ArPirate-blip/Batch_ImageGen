import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [prompts, setPrompts] = useState(['']);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  const handlePromptChange = (index, value) => {
    const newPrompts = [...prompts];
    newPrompts[index] = value;
    setPrompts(newPrompts);
  };

  const addPrompt = () => {
    setPrompts([...prompts, '']);
  };

  const removePrompt = (index) => {
    if (prompts.length > 1) {
      setPrompts(prompts.filter((_, i) => i !== index));
    }
  };

  const generateImages = async () => {
    const validPrompts = prompts.filter(p => p.trim() !== '');
    
    if (validPrompts.length === 0) {
      setError('Please enter at least one prompt');
      return;
    }

    setLoading(true);
    setError('');
    setImages([]);
    setProgress(0);

    try {
      const results = [];
      
      for (let i = 0; i < validPrompts.length; i++) {
        try {
          const response = await axios.post('/api/generate', {
            prompt: validPrompts[i]
          });

          results.push({
            prompt: validPrompts[i],
            image: response.data.image,
            success: true
          });
        } catch (err) {
          results.push({
            prompt: validPrompts[i],
            error: err.response?.data?.error || err.message,
            success: false
          });
        }

        setProgress(Math.round(((i + 1) / validPrompts.length) * 100));
      }

      setImages(results);
    } catch (err) {
      setError(err.message || 'Failed to generate images');
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = (dataUrl, index) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `generated-image-${index}.png`;
    link.click();
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🎨 Batch Image Generator</h1>
        <p>Generate multiple images using Stable Diffusion</p>
      </header>

      <div className="main-content">
        <div className="prompts-section">
          <h2>Enter Your Prompts</h2>
          <div className="prompts-list">
            {prompts.map((prompt, index) => (
              <div key={index} className="prompt-input-group">
                <label>Prompt {index + 1}</label>
                <textarea
                  value={prompt}
                  onChange={(e) => handlePromptChange(index, e.target.value)}
                  placeholder="Describe the image you want to generate..."
                  disabled={loading}
                />
                {prompts.length > 1 && (
                  <button 
                    onClick={() => removePrompt(index)}
                    className="remove-btn"
                    disabled={loading}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="button-group">
            <button 
              onClick={addPrompt} 
              className="add-btn"
              disabled={loading}
            >
              + Add Another Prompt
            </button>
            <button 
              onClick={generateImages} 
              className="generate-btn"
              disabled={loading || prompts.every(p => p.trim() === '')}
            >
              {loading ? `Generating... ${progress}%` : '🚀 Generate Images'}
            </button>
          </div>
        </div>

        {error && (
          <div className="error-message">
            <p>❌ {error}</p>
          </div>
        )}

        {images.length > 0 && (
          <div className="results-section">
            <h2>Generated Images</h2>
            <div className="results-grid">
              {images.map((result, index) => (
                <div key={index} className="result-item">
                  <p className="result-prompt"><strong>Prompt:</strong> {result.prompt}</p>
                  {result.success ? (
                    <>
                      <img src={result.image} alt={result.prompt} />
                      <button 
                        onClick={() => downloadImage(result.image, index)}
                        className="download-btn"
                      >
                        ⬇️ Download
                      </button>
                    </>
                  ) : (
                    <div className="error-result">
                      <p>❌ Failed: {result.error}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
