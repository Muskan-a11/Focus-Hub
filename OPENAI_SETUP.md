# OpenAI API Key Setup Guide

This guide will help you set up the OpenAI API key for the AI-powered standup summary feature.

## Why Do You Need This?

The AI summary feature uses OpenAI's GPT model to generate intelligent summaries of daily standup entries. This is **optional** - the standup feature works perfectly without it, but you'll get a basic summary instead of an AI-generated one.

## Step 1: Get Your OpenAI API Key

1. **Create an OpenAI Account** (if you don't have one)
   - Go to: https://platform.openai.com/signup
   - Sign up with your email or Google/Microsoft account

2. **Navigate to API Keys**
   - Go to: https://platform.openai.com/api-keys
   - Or: Dashboard → API Keys (in the left sidebar)

3. **Create a New API Key**
   - Click "Create new secret key"
   - Give it a name (e.g., "FocusHub Development")
   - Click "Create secret key"
   - **IMPORTANT**: Copy the key immediately - you won't be able to see it again!

## Step 2: Add API Key to Your Backend

1. **Open your backend `.env` file**
   ```bash
   # Location: backend/.env
   ```

2. **Add the OpenAI API Key**
   ```env
   OPENAI_API_KEY=sk-your-actual-api-key-here
   ```
   
   Replace `sk-your-actual-api-key-here` with your actual API key from Step 1.

3. **Save the file**

4. **Restart your backend server**
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart:
   npm run dev:backend
   ```

## Step 3: Verify It Works

1. **Create some standup entries** in your app
2. **Click "Generate Daily Standup Summary"** button
3. **You should see an AI-generated summary** instead of the basic fallback message

## Cost Information

- OpenAI charges based on usage (per token)
- GPT-3.5-turbo is very affordable (~$0.0015 per 1K tokens)
- A typical standup summary uses ~200-300 tokens
- **Estimated cost**: Less than $0.001 per summary
- You can set usage limits in your OpenAI account dashboard

## Troubleshooting

### Error: "Failed to generate summary"

**Possible causes:**
1. **API key not set**: Make sure `OPENAI_API_KEY` is in your `.env` file
2. **Invalid API key**: Double-check the key is correct (starts with `sk-`)
3. **No credits**: Check your OpenAI account has credits/billing set up
4. **Server not restarted**: Restart your backend after adding the key

### Error: "AI summary unavailable"

This means the API key is not configured. The feature will still work but show a basic summary instead.

### Check if API Key is Loaded

You can verify the API key is loaded by checking your backend logs when you start the server. If there are no errors, it's loaded correctly.

## Security Best Practices

1. **Never commit your `.env` file** to Git
   - It's already in `.gitignore`
   - Double-check before committing

2. **Use different keys for different environments**
   - Development key for local development
   - Production key for production (with usage limits)

3. **Rotate keys regularly**
   - If a key is exposed, regenerate it immediately
   - Update your `.env` file with the new key

4. **Set usage limits**
   - In OpenAI dashboard → Settings → Limits
   - Set monthly spending limits to prevent unexpected charges

## Alternative: Use Without OpenAI

If you don't want to use OpenAI, the standup feature still works perfectly! You'll just get a basic summary that shows:
- Number of team members who submitted standups
- Number of completed tasks
- A message to configure OpenAI for detailed summaries

## Example `.env` File

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/focushub

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:5173

# OpenAI Configuration (Optional)
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

## Need Help?

- OpenAI Documentation: https://platform.openai.com/docs
- OpenAI Support: https://help.openai.com
- Check backend logs for specific error messages

