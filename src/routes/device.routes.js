'use strict';

const express = require('express');
const asyncHandler = require('../middleware/async-handler');
const { requireFields } = require('../middleware/validate');
const controller = require('../controllers/device.controller');

const router = express.Router();

/**
 * @openapi
 * components:
 *   schemas:
 *     Device:
 *       type: object
 *       properties:
 *         userName: { type: string, example: ShaYas65 }
 *         deviceId: { type: string, example: device-abc-123 }
 *         platform: { type: string, enum: [ios, android, web], example: ios }
 *         token: { type: string, example: fcm-registration-token }
 *         appVersion: { type: string, nullable: true, example: 1.4.0 }
 *         registeredAt: { type: string, format: date-time }
 *         lastUpdatedAt: { type: string, format: date-time }
 */

/**
 * @openapi
 * /api/devices/register:
 *   post:
 *     summary: Register or update a device token
 *     tags: [Devices]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userName, deviceId, platform, token]
 *             properties:
 *               userName: { type: string, example: ShaYas65 }
 *               deviceId: { type: string, example: device-abc-123 }
 *               platform: { type: string, enum: [ios, android, web], example: ios }
 *               token: { type: string, example: fcm-registration-token }
 *               appVersion: { type: string, example: 1.4.0 }
 *     responses:
 *       200: { description: Device registered or updated (idempotent upsert), content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       400: { description: Validation error, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.post(
  '/register',
  requireFields(['userName', 'deviceId', 'platform', 'token']),
  asyncHandler(controller.register)
);

/**
 * @openapi
 * /api/devices/deregister:
 *   post:
 *     summary: Remove a device (by deviceId or token)
 *     tags: [Devices]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deviceId: { type: string, example: device-abc-123 }
 *               token: { type: string, example: fcm-registration-token }
 *     responses:
 *       200: { description: Device deregistered, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: Device not found, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.post('/deregister', asyncHandler(controller.deregister));

/**
 * @openapi
 * /api/devices:
 *   get:
 *     summary: List all registered devices
 *     tags: [Devices]
 *     responses:
 *       200: { description: All devices, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 */
router.get('/', asyncHandler(controller.list));

/**
 * @openapi
 * /api/devices/{userName}:
 *   get:
 *     summary: List a user's registered devices
 *     tags: [Devices]
 *     parameters:
 *       - in: path
 *         name: userName
 *         required: true
 *         schema: { type: string }
 *         example: ShaYas65
 *     responses:
 *       200: { description: User's devices, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 */
router.get('/:userName', asyncHandler(controller.listByUser));

module.exports = router;
