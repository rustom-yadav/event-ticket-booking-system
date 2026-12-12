import { Router } from 'express';
import { loginUser } from './login.js';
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

authRouter.post('/login', async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    if (!result.ok) {
      res.status(result.status).json({ message: result.message });
      return;
    }
    res.status(200).json({ token: result.token });
  } catch (error) {
    next(error);
  }
});
