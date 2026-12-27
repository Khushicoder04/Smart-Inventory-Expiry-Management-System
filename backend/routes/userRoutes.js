
const express = require("express");

const router = express.Router();

const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require("../controllers/userController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");


router.use(protect, authorize("Admin"));

//to get all the users
router.get("/", getAllUsers);


router.post("/", createUser);


router.get("/:id", getUserById);


router.put("/:id", updateUser);


router.delete("/:id", deleteUser);

module.exports = router;
