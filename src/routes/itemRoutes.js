router.post("/", verifyToken, allowRoles("ADMIN"), createItem);
router.get("/", verifyToken, getItems);
router.put("/:id", verifyToken, allowRoles("ADMIN"), updateItem);
router.delete("/:id", verifyToken, allowRoles("ADMIN"), deleteItem);