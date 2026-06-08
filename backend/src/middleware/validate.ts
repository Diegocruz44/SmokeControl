import { validationResult, ValidationChain } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/** Valida resultados do express-validator e retorna erros formatados */
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(validations.map((v) => v.run(req)));

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ message: 'Dados inválidos', errors: errors.array() });
      return;
    }
    next();
  };
};
