const { z } = require('zod');

/**
 * Middleware to validate request data against a Zod schema.
 * @param {z.ZodSchema} schema - The Zod schema to validate against.
 * @param {'body' | 'query' | 'params'} source - The part of the request to validate (default: 'body').
 */
const validate = (schema, source = 'body') => (req, res, next) => {
    try {
        schema.parse(req[source]);
        next();
    } catch (error) {
        if (error instanceof z.ZodError) {
            const errorMessages = error.errors.map((issue) => {
                const field = issue.path.join('.');
                return `${field.charAt(0).toUpperCase() + field.slice(1)} ${issue.message}`;
            });
            const message = errorMessages.join(', ');
            res.status(400).json({ 
                success: false,
                message: message || 'Validation error'
            });
        } else {
            res.status(500).json({ 
                success: false,
                message: 'Internal Server Error' 
            });
        }
    }
};

module.exports = validate;
