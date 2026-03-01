const { cleanEnv, str, port, url } = require('envalid');

const env = cleanEnv(process.env, {
    NODE_ENV: str({ choices: ['development', 'test', 'production'], default: 'development' }),
    PORT: port({ default: 5001 }),
    MONGODB_URI: url(),
    GEMINI_API_KEY: str({ default: '' }),
    // Chat server specific
    MAIN_API_URL: url(),
    STANDUP_SYSTEM_TOKEN: str({ default: '' }), // Optional if not always used, but good to validate structure
    CORS_ORIGIN: str({ default: 'http://localhost:5173' }),
});

module.exports = env;
