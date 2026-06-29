'use strict';

/**
 * Root router. Aggregates all feature routers under `/api` and is the single
 * place where new resource routes get mounted as later phases are added
 * (devices, entries, notifications).
 */

const express = require('express');

const router = express.Router();

router.use('/devices', require('./device.routes'));
router.use('/entries', require('./entry.routes'));
router.use('/notifications', require('./notification.routes'));

module.exports = router;
