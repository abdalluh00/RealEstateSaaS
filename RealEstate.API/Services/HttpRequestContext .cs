using Microsoft.AspNetCore.Http;
using RealEstate.Application.Common.Interfaces;

namespace RealEstate.API.Services
{
    public class HttpRequestContext : IRequestContext
    {
        private readonly IHttpContextAccessor _http;

        public HttpRequestContext(IHttpContextAccessor http)
            => _http = http;

        public string IpAddress =>
            _http.HttpContext?.Connection
                .RemoteIpAddress?.ToString() ?? "unknown";

        public string UserAgent =>
            _http.HttpContext?.Request.Headers
                .UserAgent.ToString() ?? "unknown";
    }
}