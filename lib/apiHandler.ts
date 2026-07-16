import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

type RouteHandler = (request: Request, context: any) => Promise<NextResponse> | NextResponse;

export function withApiHandler(handler: RouteHandler) {
  return async (request: Request, context: any) => {
    const timestamp = new Date().toISOString();
    const url = request.url;
    const method = request.method;

    try {
      return await handler(request, context);
    } catch (error: any) {
      console.error(`[${timestamp}] ERROR in [${method}] ${url}:`, error);

      if (error instanceof ZodError) {
        return NextResponse.json(
          {
            success: false,
            error: 'Validation Error',
            details: error.issues.map(err => ({
              path: err.path.join('.'),
              message: err.message,
            })),
          },
          { status: 400 }
        );
      }

      // Handle DB/Supabase errors explicitly if they match error formats
      if (error.code && typeof error.code === 'string') {
        return NextResponse.json(
          {
            success: false,
            error: 'Database Error',
            message: error.message || 'A database error occurred.',
            code: error.code,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: 'Internal Server Error',
          message: error.message || 'An unexpected error occurred.',
        },
        { status: 500 }
      );
    }
  };
}
