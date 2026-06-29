'use strict';

const express = require('express');
const asyncHandler = require('../middleware/async-handler');
const controller = require('../controllers/entry.controller');

const router = express.Router();

/**
 * @openapi
 * /api/entries:
 *   get:
 *     summary: List all entries
 *     tags: [Entries]
 *     responses:
 *       200: { description: All entries, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 */
router.get('/', asyncHandler(controller.list));

/**
 * @openapi
 * /api/entries/random:
 *   get:
 *     summary: Get a random entry
 *     tags: [Entries]
 *     responses:
 *       200: { description: A random entry, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: No entries available, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
// Declared BEFORE "/:id" so "random" is not captured as an id.
router.get('/random', asyncHandler(controller.getRandom));

/**
 * @openapi
 * /api/entries/{id}:
 *   get:
 *     summary: Get an entry by id
 *     tags: [Entries]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         example: 12309
 *     responses:
 *       200: { description: The entry, content: { application/json: { schema: { $ref: '#/components/schemas/ApiSuccess' } } } }
 *       404: { description: Entry not found, content: { application/json: { schema: { $ref: '#/components/schemas/ApiError' } } } }
 */
router.get('/:id', asyncHandler(controller.getById));

module.exports = router;
