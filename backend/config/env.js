const { cleanEnv, str, port, url } = require('envalid');

const env = cleanEnv(process.env, {
    NODE_ENV: str({ choices: ['development', 'test', 'production'], default: 'development' }),
    PORT: port({ default: 5000 }),
    MONGODB_URI: url(),
    JWT_SECRET: str(),
    GEMINI_API_KEY: str({ default: '' }),
    CORS_ORIGIN: str({ default: 'http://localhost:5173' }),
});

module.exports = env;
