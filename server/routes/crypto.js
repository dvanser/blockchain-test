const express = require("express");
const router = express.Router();
const cryptoController = require("../controller/crypto");

router.get("/address", cryptoController.getWalletAddress);

module.exports = router;
