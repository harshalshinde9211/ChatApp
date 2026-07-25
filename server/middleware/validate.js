const Joi = require("joi");

// Joi schemas for request body validation

const registerSchema = Joi.object({
    name: Joi.string().trim().min(2).max(50).required().messages({
        "string.min": "Name must be at least 2 characters",
        "string.max": "Name cannot exceed 50 characters",
        "any.required": "Name is required",
    }),
    email: Joi.string().email().required().messages({
        "string.email": "Please provide a valid email",
        "any.required": "Email is required",
    }),
    password: Joi.string().min(6).required().messages({
        "string.min": "Password must be at least 6 characters",
        "any.required": "Password is required",
    }),
});

const loginSchema = Joi.object({
    email: Joi.string().email().required().messages({
        "string.email": "Please provide a valid email",
        "any.required": "Email is required",
    }),
    password: Joi.string().required().messages({
        "any.required": "Password is required",
    }),
});

const messageSchema = Joi.object({
    text: Joi.string().trim().min(1).max(1000).required().messages({
        "string.min": "Message cannot be empty",
        "string.max": "Message cannot exceed 1000 characters",
        "any.required": "Message text is required",
    }),
});

// Middleware factory — validates req.body against given schema
const validate = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
        const messages = error.details.map((d) => d.message);
        return res.status(400).json({ message: messages[0], errors: messages });
    }
    next();
};

module.exports = { validate, registerSchema, loginSchema, messageSchema };
