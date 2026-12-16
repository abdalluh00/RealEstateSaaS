namespace RealEstate.API.Middleware
{
    public sealed class SecurityHeadersMiddleware(RequestDelegate next)
    {
        public Task InvokeAsync(HttpContext context)
        {
            // set when the response starts, so headers also reach 401/403/429/500 responses
            // and never get overwritten by what a controller added
            context.Response.OnStarting(() =>
            {
                var headers = context.Response.Headers;
                var path = context.Request.Path;

                headers["X-Content-Type-Options"] = "nosniff";
                headers["X-Frame-Options"] = "DENY";
                headers["Referrer-Policy"] = "no-referrer";

                // JSON responses: nothing should ever load from them, and sensitive data must not be cached.
                // Not applied to /api/files: uploads are served for the browser to display, and a
                // blanket policy can break the built-in PDF viewer. Those rely on nosniff plus the
                // extension and file-signature checks done at upload.
                if (path.StartsWithSegments("/api") && !path.StartsWithSegments("/api/files"))
                {
                    headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
                    if (!headers.ContainsKey("Cache-Control"))
                        headers["Cache-Control"] = "no-store";
                }
                return Task.CompletedTask;
            });

            return next(context);
        }
    }
}