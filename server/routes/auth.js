const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const registerSchema = {
  name: { type: 'string', required: true, min: 2, max: 120 },
  email: { type: 'email', required: true, max: 160 },
  phone: { type: 'phone' },
  password: { type: 'string', required: true, min: 8, max: 128, trim: false }
};

const loginSchema = {
  email: { type: 'email', required: true, max: 160 },
  password: { type: 'string', required: true, min: 1, max: 128, trim: false }
};

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', protect, getMe);

module.exports = router;
