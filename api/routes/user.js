const router = require('express').Router();

const { me, updateMe, updatePassword } = require('../controller/userController');
const { getHome, updateHome } = require('../controller/homeController');
const { listDevices, createDevice, rotateDeviceKey, deleteDevice } = require('../controller/deviceController');
const { withHome } = require('../middleware/auth');

// Everything here needs the auth cookie and works on the signed-in user's own data.
router.get('/me', withHome, me);
router.put('/me', withHome, updateMe);
router.put('/me/password', withHome, updatePassword);

router.get('/home', withHome, getHome);
router.put('/home', withHome, updateHome);

router.get('/devices', withHome, listDevices);
router.post('/devices', withHome, createDevice);
router.post('/devices/:id/rotate-key', withHome, rotateDeviceKey);
router.delete('/devices/:id', withHome, deleteDevice);

module.exports = router;
