import { Router } from 'express';
import { registerUser } from './register.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const result = await registerUser(req.body);
    if (!result.ok) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    res.status(201).json(result.user);
  } catch (error) {
    next(error);
  }
});
