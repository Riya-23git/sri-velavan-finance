import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny, z } from 'zod';

/** Parses req.body/query/params with zod; replaces them with the parsed (sanitised) values. */
export const validate = <T extends ZodTypeAny>(schema: T, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req[source]);
    if (!r.success) return next(r.error);
    if (source === 'query') Object.defineProperty(req, 'query', { value: r.data, writable: true });
    else (req as unknown as Record<string, unknown>)[source] = r.data;
    next();
  };
export type Infer<T extends ZodTypeAny> = z.infer<T>;
