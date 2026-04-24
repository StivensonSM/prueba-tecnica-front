import {
  HttpErrorResponse,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiErrorService } from './api-error.service';

export const errorInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => {
  const errorService = inject(ApiErrorService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let message: string;

      switch (error.status) {
        case 0:
          message = 'No internet connection. Please check your network.';
          break;
        case 400:
          message = 'Bad request. Please verify the submitted data.';
          break;
        case 401:
          message = 'Unauthorized. Please sign in and try again.';
          break;
        case 403:
          message = 'You do not have permission to perform this action.';
          break;
        case 404:
          message = 'The requested resource was not found.';
          break;
        case 500:
        case 502:
        case 503:
          message = 'A server error occurred. Please try again later.';
          break;
        default:
          message = `Unexpected error (${error.status}). Please try again.`;
      }

      errorService.setError(message);

      return throwError(() => new Error(message));
    }),
  );
};
