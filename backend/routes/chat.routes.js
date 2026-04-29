const express = require('express');
const multer  = require('multer');
const upload  = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const { sendMessage, streamMessage, getHistory, getConversations, newChat } = require('../controllers/chat.controller');
const { autocomplete }    = require('../controllers/autocomplete.controller');
const { submitFeedback }  = require('../controllers/feedback.controller');
const { analyzeFile }     = require('../controllers/vision.controller');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/message',       authMiddleware, sendMessage);
router.post('/stream',        authMiddleware, streamMessage);
router.post('/new',           authMiddleware, newChat);
router.post('/complete',      authMiddleware, autocomplete);
router.post('/feedback',      authMiddleware, submitFeedback);
router.post('/vision',        authMiddleware, upload.single('file'), analyzeFile);
router.get('/history',        authMiddleware, getHistory);
router.get('/conversations',  authMiddleware, getConversations);

module.exports = router;
