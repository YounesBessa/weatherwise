const router = require('express').Router();

const {updateUser, findUser, passUpdate} = require('../controller/userController')
const { verifyUser } = require('../middleware/auth')

router.put('/pass-update/:id', verifyUser, passUpdate);
router.put('/user-update/:id', verifyUser, updateUser);
router.get('/:id', verifyUser, findUser)

module.exports = router;
