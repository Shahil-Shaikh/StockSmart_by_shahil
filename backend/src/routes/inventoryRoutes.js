import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listProducts, createProduct, getProduct, updateProduct, deleteProduct,
  listMovements, createMovement, listSales, dashboardStats,
} from '../controllers/inventoryController.js';

const router = Router();
router.use(protect);

router.get('/products', listProducts);
router.post('/products', createProduct);
router.get('/products/:id', getProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);
router.get('/products/:id/movements', listMovements);
router.post('/products/:id/movements', createMovement);
router.get('/sales', listSales);
router.get('/dashboard/stats', dashboardStats);

export default router;
