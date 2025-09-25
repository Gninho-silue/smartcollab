import { NextFunction, Request, Response } from 'express';
import Joi from 'joi';
import { ValidationError } from '../types';

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    console.log('🔍 Debug: validateRequest called with:', {
      schema: schema.describe().keys,
      body: req.body,
      url: req.url,
    });

    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      console.log('🔍 Debug: Validation failed:', error.details);
      const validationErrors: ValidationError[] = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value,
      }));

      res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validationErrors,
        timestamp: new Date(),
      });
      return;
    }

    console.log('🔍 Debug: Validation successful, validated body:', value);
    req.body = value;
    next();
  };
};

export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const validationErrors: ValidationError[] = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value,
      }));

      res.status(400).json({
        success: false,
        error: 'Invalid parameters',
        details: validationErrors,
        timestamp: new Date(),
      });
      return;
    }

    req.params = value;
    next();
  };
};

export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const validationErrors: ValidationError[] = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value,
      }));

      res.status(400).json({
        success: false,
        error: 'Invalid query parameters',
        details: validationErrors,
        timestamp: new Date(),
      });
      return;
    }

    req.query = value;
    next();
  };
};

// SUPPRIME L'ANCIEN errorHandler - on utilise maintenant celui de errorHandler.ts
