const { z } = require('zod');

const standupSchema = z.object({
    yesterday: z.string()
        .min(1, 'Yesterday field is required')
        .max(1000, 'Yesterday field cannot be more than 1000 characters'),
    today: z.string()
        .min(1, 'Today field is required')
        .max(1000, 'Today field cannot be more than 1000 characters'),
    blockers: z.string()
        .max(500, 'Blockers field cannot be more than 500 characters')
        .optional()
        .default(''),
    date: z.string().datetime().optional() // Optional, defaults to now
});

module.exports = {
    standupSchema,
};

