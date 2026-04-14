const express = require('express');
const cors = require('cors');
const { InferenceClient } = require('@huggingface/inference');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Store for API key (loaded from environment)
const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;
const hfClient = HF_API_KEY ? new InferenceClient(HF_API_KEY) : null;

// Models available on Hugging Face free tier
const MODELS = {
  'stable-diffusion-xl': 'stabilityai/stable-diffusion-xl-base-1.0',
  'stable-diffusion-v1-5': 'runwayml/stable-diffusion-v1-5',
  'openjourney': 'prompthero/openjourney',
};

const MODEL_PROVIDERS = {
  'stable-diffusion-xl': 'nscale',
  'stable-diffusion-v1-5': 'hf-inference',
  'openjourney': 'hf-inference',
};

const DEFAULT_MODEL_KEY = 'stable-diffusion-xl';
const DEFAULT_MODEL_ID = MODELS[DEFAULT_MODEL_KEY];
const DEFAULT_PROVIDER = MODEL_PROVIDERS[DEFAULT_MODEL_KEY];

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

const parseErrorBody = (data) => {
  try {
    if (!data) return null;
    const raw = Buffer.isBuffer(data) || data instanceof ArrayBuffer
      ? Buffer.from(data).toString('utf8')
      : typeof data === 'string'
        ? data
        : JSON.stringify(data);

    const parsed = JSON.parse(raw);
    return parsed.error || parsed.detail || raw;
  } catch {
    return typeof data === 'string' ? data : null;
  }
};

// Image generation endpoint
app.post('/api/generate', async (req, res) => {
  try {
    const { prompt, model = DEFAULT_MODEL_KEY } = req.body;

    if (!prompt || prompt.trim() === '') {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!HF_API_KEY) {
      return res.status(500).json({ 
        error: 'Hugging Face API key not configured. See README for setup instructions.' 
      });
    }

    const selectedModelKey = model || DEFAULT_MODEL_KEY;
    const modelId = MODELS[selectedModelKey] || DEFAULT_MODEL_ID;
    const provider = MODEL_PROVIDERS[selectedModelKey] || DEFAULT_PROVIDER;

    console.log(`Generating image for prompt: "${prompt}" using model: ${modelId} and provider: ${provider}`);

    const result = await hfClient.textToImage({
      model: modelId,
      provider,
      inputs: prompt,
      parameters: {
        num_inference_steps: 20,
      },
    });

    let imageBuffer;
    if (Buffer.isBuffer(result)) {
      imageBuffer = result;
    } else if (result?.arrayBuffer) {
      imageBuffer = Buffer.from(await result.arrayBuffer());
    } else if (ArrayBuffer.isView(result)) {
      imageBuffer = Buffer.from(result.buffer);
    } else {
      throw new Error('Unexpected image result type from Hugging Face client');
    }

    const imageDataUrl = `data:image/png;base64,${imageBuffer.toString('base64')}`;

    res.json({ 
      success: true, 
      image: imageDataUrl,
      prompt,
      model: modelId,
      provider,
    });

  } catch (error) {
    console.error('Error generating image:', error.message);

    let errorMessage = 'Failed to generate image';
    const httpStatus = error.response?.status;
    const parsedError = parseErrorBody(error.response?.data);

    if (httpStatus === 401 || httpStatus === 403) {
      errorMessage = 'Invalid or expired API key. Check your HUGGINGFACE_API_KEY.';
    } else if (httpStatus === 410) {
      errorMessage = 'The selected model is not available. Please try a different model or verify your Hugging Face account access.';
    } else if (httpStatus === 429) {
      errorMessage = 'Rate limited. Please wait before generating more images.';
    } else if (httpStatus === 503) {
      errorMessage = 'Model is loading. Please try again in a few moments.';
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = 'Request timeout. Model might be busy.';
    } else if (parsedError) {
      errorMessage = parsedError;
    }

    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? parsedError || error.message : undefined
    });
  }
});

// List available models
app.get('/api/models', (req, res) => {
  res.json({
    models: Object.keys(MODELS),
    description: 'Available models on Hugging Face free tier'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`✅ API Key configured: ${HF_API_KEY ? 'Yes' : 'No'}`);
  if (!HF_API_KEY) {
    console.log('⚠️  WARNING: HUGGINGFACE_API_KEY not set. Image generation will fail.');
    console.log('📖 See README.md for setup instructions.');
  }
});
