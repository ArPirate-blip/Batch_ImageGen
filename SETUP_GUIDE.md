# 🚀 Quick Start Guide (5 minutes)

## Step 1: Get Your Free API Key (2 min)

1. Visit: https://huggingface.co/join
2. Sign up with email or GitHub
3. Verify your email
4. Go to: https://huggingface.co/settings/tokens
5. Create new token with "Read" access
6. **Copy the token** (starts with `hf_`)

## Step 2: Configure Your API Key (1 min)

In the `server` folder, create a file called `.env`:

```
HUGGINGFACE_API_KEY=hf_your_token_here_paste_it
PORT=5000
```

Replace `hf_your_token_here_paste_it` with your actual token!

## Step 3: Install & Run (2 min)

```bash
# Install everything
npm run install-all

# Start the app
npm run dev
```

**That's it!** 

- Frontend opens at: http://localhost:3000
- Backend runs at: http://localhost:5000

## Step 4: Generate Images!

1. Type a prompt like: "A beautiful sunset over mountains"
2. Click "Generate Images"
3. Wait 10-30 seconds for your image
4. Download it!

## Common Issues

**"API key error"** → Make sure `.env` file is in the `server` folder with correct token  
**"Timeout" → Model is loading (first time), wait 1 minute  
**"Rate limited"** → Free tier has limits, wait 1-2 minutes  

## Full Troubleshooting

See README.md for detailed troubleshooting and advanced configuration.

## That's All! 

You now have a free image generation app. Enjoy! 🎨
