'use strict';

const entryService = require('../services/entry.service');
const { success } = require('../utils/api-response');

async function list(req, res) {
  const entries = await entryService.getAllEntries();
  return success(res, entries, `${entries.length} entr(y/ies).`);
}

async function getRandom(req, res) {
  const entry = await entryService.getRandomEntry();
  return success(res, entry, 'Random entry.');
}

async function getById(req, res) {
  const entry = await entryService.getEntryById(req.params.id);
  return success(res, entry, `Entry ${req.params.id}.`);
}

module.exports = { list, getRandom, getById };
