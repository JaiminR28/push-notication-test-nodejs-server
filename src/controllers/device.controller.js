'use strict';

/**
 * Device controllers — parse the request, call the service, shape the response.
 * No business logic and no storage access here.
 */

const deviceService = require('../services/device.service');
const { success } = require('../utils/api-response');

async function register(req, res) {
  // Register is an idempotent upsert, so it always returns 200 (whether the
  // device was newly created or updated). This avoids 201 tripping strict HTTP
  // clients that only treat 200 as success. The created/updated distinction is
  // conveyed via the message and the `created` flag in the response data.
  const { device, created } = await deviceService.registerDevice(req.body);
  return success(
    res,
    { ...device, created },
    created ? 'Device registered.' : 'Device updated.'
  );
}

async function deregister(req, res) {
  await deviceService.deregisterDevice(req.body);
  return success(res, null, 'Device deregistered.');
}

async function list(req, res) {
  const devices = await deviceService.getAllDevices();
  return success(res, devices, `${devices.length} device(s).`);
}

async function listByUser(req, res) {
  const devices = await deviceService.getDevicesByUserName(req.params.userName);
  return success(res, devices, `${devices.length} device(s) for user ${req.params.userName}.`);
}

module.exports = { register, deregister, list, listByUser };
