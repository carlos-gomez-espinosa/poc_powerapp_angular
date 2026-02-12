import { type HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const dataverseHeadersInterceptor: HttpInterceptorFn = (req, next) => {
  const dataverseUrl = environment.dataverse.baseUrl;

  if (req.url.startsWith(dataverseUrl)) {
    const cloned = req.clone({
      setHeaders: {
        'OData-MaxVersion': '4.0',
        'OData-Version': '4.0',
        Accept: 'application/json',
        'Content-Type': 'application/json; charset=utf-8',
        Prefer: 'odata.include-annotations="*",return=representation',
      },
    });
    return next(cloned);
  }

  return next(req);
};
