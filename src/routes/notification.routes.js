'use strict';

const express = require('express');
const asyncHandler = require('../middleware/async-handler');
const { requireFields } = require('../middleware/validate');
const controller = require('../controllers/notification.controller');

const router = express.Router();

/**
 * @openapi
 * /api/notifications/send:
 *   post:
 *     summary: Build a notification from an entry and send it to a user's devices
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userName, entryId]
 *             properties:
 *               userName: { type: string, example: ShaYas65 }
 *               entryId: { type: integer, example: 12309 }
 *     responses:
 *       200: { description: Sent, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: Entry or device not found, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.post(
  '/send',
  requireFields(['userName', 'entryId']),
  asyncHandler(controller.send)
);

/**
 * @openapi
 * /api/notifications/custom:
 *   post:
 *     summary: Send a custom notification to a user's devices
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userName, title, body]
 *             properties:
 *               userName: { type: string, example: ShaYas65 }
 *               title: { type: string, example: Hello }
 *               body: { type: string, example: Testing }
 *               data:
 *                 type: object
 *                 example: { screen: Dashboard }
 *     responses:
 *       200: { description: Sent, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: No devices for user, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.post(
  '/custom',
  requireFields(['userName', 'title', 'body']),
  asyncHandler(controller.custom)
);

/**
 * @openapi
 * /api/notifications/random:
 *   post:
 *     summary: Pick a random entry, build a notification, and send it
 *     description: Recipient defaults to the entry's lastUpdatedBy, or pass an explicit userName.
 *     tags: [Notifications]
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userName: { type: string, example: ShaYas65 }
 *     responses:
 *       200: { description: Sent, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: No entries or no devices, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.post('/random', asyncHandler(controller.random));

/**
 * @openapi
 * /api/notifications/broadcast:
 *   post:
 *     summary: Send a custom notification to every registered device
 *     tags: [Notifications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, body]
 *             properties:
 *               title: { type: string, example: System maintenance }
 *               body: { type: string, example: The app will be down at 10pm }
 *               data:
 *                 type: object
 *                 example: { screen: Dashboard }
 *     responses:
 *       200: { description: Broadcast summary, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: No registered devices, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.post(
  '/broadcast',
  requireFields(['title', 'body']),
  asyncHandler(controller.broadcast)
);

/**
 * @openapi
 * /api/notifications/history:
 *   get:
 *     summary: Get notification history (newest first)
 *     tags: [Notifications]
 *     responses:
 *       200: { description: History, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 */
router.get('/history', asyncHandler(controller.history));

module.exports = router;
