import { Router } from 'express';
import {
  createRelease,
  deleteRelease,
  getHealth,
  getRelease,
  listReleases,
  resetDemo,
  updateRelease,
} from '../controllers/releaseController.js';

export const apiRouter = Router();

apiRouter.get('/health', getHealth);

apiRouter.get('/releases', listReleases);
apiRouter.post('/releases', createRelease);
apiRouter.post('/releases/reset-demo', resetDemo);
apiRouter.get('/releases/:id', getRelease);
apiRouter.patch('/releases/:id', updateRelease);
apiRouter.delete('/releases/:id', deleteRelease);
