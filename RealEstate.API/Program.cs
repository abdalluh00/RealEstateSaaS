using Hangfire;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using RealEstate.API.Authorization;
using RealEstate.API.Configuration;
using RealEstate.API.Extensions;
using RealEstate.API.HealthChecks;
using RealEstate.API.Helpers;
using RealEstate.API.Middleware;
using RealEstate.API.Services;
using RealEstate.Application;
using RealEstate.Application.Common.Interfaces;
using RealEstate.Domain.Common.Enums;
using RealEstate.Domain.Interfaces;
using RealEstate.Infrastructure;
using RealEstate.Infrastructure.Persistence;
using RealEstate.Infrastructure.Persistence.Seeders;
using RealEstate.Shared.Authorization;
using Serilog;
using Swashbuckle.AspNetCore.Filters;
using System.Reflection;
using System.Security.Claims;
using System.Text;
using System.Text.Json.Serialization;

// ── Bootstrap logger — captures startup errors ────────────
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting RealEstate API...");

    var builder = WebApplication.CreateBuilder(args);

    StartupChecks.EnsureConfigured(builder.Configuration, builder.Environment);
    builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false);   // don't announce the server software

    builder.Services.AddHealthChecks(builder.Configuration);
    // API layer owns this registration
    builder.Services.AddScoped<ITokenService, CookieTokenService>();
    builder.Services.AddScoped<IRequestContext, HttpRequestContext>();

    builder.Services.AddHsts(o =>
    {
        o.MaxAge = TimeSpan.FromDays(30);   // raise to 365 once everything is confirmed on HTTPS
        o.IncludeSubDomains = false;
        o.Preload = false;
    });

    // ── Serilog ───────────────────────────────────────────
    builder.Host.UseSerilog((context, services, config) =>
        config
            .ReadFrom.Configuration(context.Configuration)
            .ReadFrom.Services(services)
            .Enrich.FromLogContext()
            .Enrich.WithMachineName()
            .Enrich.WithThreadId());

    // ── Controllers ───────────────────────────────────────
    builder.Services.AddControllers()
        .AddJsonOptions(options =>
            options.JsonSerializerOptions.Converters
                .Add(new JsonStringEnumConverter()));

    builder.Services.AddEndpointsApiExplorer();

    // ── Swagger ───────────────────────────────────────────
    builder.Services.AddSwaggerGen(options =>
    {
        options.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "RealEstate SaaS API",
            Version = "v1",
            Description = "نظام إدارة العقارات — واجهة برمجية متكاملة للسوق السعودي"
        });

        // ── Read XML comments ─────────────────────────
        var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
        var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
        options.IncludeXmlComments(xmlPath, includeControllerXmlComments: true);

        // ── Show request/response examples ────────────
        options.ExampleFilters();

        // ── JWT Auth ──────────────────────────────────
        var securityScheme = new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = JwtBearerDefaults.AuthenticationScheme,
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Description = "أدخل JWT Token هنا — مثال: Bearer eyJhbGci..."
        };

        options.AddSecurityDefinition("Bearer", securityScheme);
        options.AddSecurityRequirement(document =>
     new OpenApiSecurityRequirement
     {
        {
            new OpenApiSecuritySchemeReference("Bearer", document),
            new List<string>()
        }
     });
    });

    // ── Register example filters ──────────────────────
    builder.Services.AddSwaggerExamplesFromAssemblyOf<Program>();

    // ── Application + Infrastructure ──────────────────────
    builder.Services.AddApplication();
    builder.Services.AddInfrastructure(builder.Configuration);

    // ── JWT Authentication ────────────────────────────────
    var jwtSettings = builder.Configuration.GetSection("Jwt");
    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings["Issuer"],
            ValidAudience = jwtSettings["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings["Key"]!)),
            ClockSkew = TimeSpan.Zero
            // No grace period — 15 min means exactly 15 min
        };

        options.Events = new JwtBearerEvents
        {
            // ── Read token from cookie ────────────────────
            OnMessageReceived = context =>
            {
                var token = CookieHelper.GetAccessToken(context.Request);
                if (!string.IsNullOrEmpty(token))
                    context.Token = token;
                return Task.CompletedTask;
            },

            OnAuthenticationFailed = context =>
            {
                Log.Warning(
                    "JWT authentication failed: {Error}",
                    context.Exception.Message);
                return Task.CompletedTask;
            },


            OnForbidden = async context =>
            {
                Log.Warning(
                    "Forbidden access attempt to {Path}",
                    context.HttpContext.Request.Path);

                var http = context.HttpContext;

                Guid? ClaimId(string type) =>
                    Guid.TryParse(http.User.FindFirstValue(type), out var g)
                        ? g
                        : null;

                await http.RequestServices
                    .GetRequiredService<IAuditLogger>()
                    .LogAsync(
                        new AuditEntry("AccessDenied", AuditOutcome.Denied)
                        {
                            CompanyId = ClaimId("CompanyId"),
                            UserId = ClaimId(ClaimTypes.NameIdentifier),
                            UserRole = http.User.FindFirstValue(ClaimTypes.Role),
                            Subject = $"{http.Request.Method} {http.Request.Path}"
                        });
            }

        };
    });

    // ── Authorization ─────────────────────────────────────
    builder.Services.AddAuthorization(options =>
    {
        options.AddPolicy(Policies.AdminAndUp, policy =>
            policy.RequireRole(Roles.Owner, Roles.Admin));

        options.AddPolicy(Policies.AgentAndUp, policy =>
            policy.RequireRole(Roles.Viewer, Roles.Admin, Roles.Agent, Roles.Owner));

        options.AddPolicy(Policies.SameCompany, policy =>
            policy.Requirements.Add(new SameCompanyRequirement()));

        options.AddPolicy(Policies.StaffOnly, policy =>
           policy.RequireRole(Roles.Owner, Roles.Admin, Roles.Agent));

        options.AddPolicy(Policies.OwnerOnly, p => p.RequireRole(Roles.Owner));
    });

    builder.Services.AddScoped<IAuthorizationHandler, SameCompanyHandler>();

    // ── CORS ──────────────────────────────────────────────
    var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
    builder.Services.AddCors(options => options.AddPolicy("AllowFrontend", policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

    // ── wwwroot auto-create ───────────────────────────────
    var uploadsPath = Path.Combine(
        builder.Environment.WebRootPath ??
        Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"),
        "uploads");
    Directory.CreateDirectory(uploadsPath);

    var app = builder.Build();

    app.UseMiddleware<SecurityHeadersMiddleware>();
    if (!app.Environment.IsDevelopment()) app.UseHsts();   // ahead of ExceptionMiddleware and the redirect

    // ── Seed database (development only) ──────────────────
    if (app.Environment.IsDevelopment())
    {
        using var scope = app.Services.CreateScope();
        var context = scope.ServiceProvider
            .GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider
            .GetRequiredService<ILogger<Program>>();
        await DatabaseSeeder.SeedAsync(context, logger);
    }

    // ── Middleware Pipeline ───────────────────────────────
    app.UseMiddleware<ExceptionMiddleware>();

    // ── Serilog request logging ───────────────────────────
    app.UseSerilogRequestLogging(options =>
    {
        options.MessageTemplate =
            "HTTP {RequestMethod} {RequestPath} → {StatusCode} ({Elapsed:0.0000}ms)";

        // Enrich with additional context
        options.EnrichDiagnosticContext = (diagnosticContext, httpContext) =>
        {
            diagnosticContext.Set("RequestHost", httpContext.Request.Host.Value);
            diagnosticContext.Set("RequestScheme", httpContext.Request.Scheme);
            diagnosticContext.Set("UserAgent",
                httpContext.Request.Headers["User-Agent"].ToString());

            // Log CompanyId from JWT if available
            var companyId = httpContext.User
                .FindFirst("CompanyId")?.Value;
            if (!string.IsNullOrEmpty(companyId))
                diagnosticContext.Set("CompanyId", companyId);
        };

        // Skip health check and static file noise
        options.GetLevel = (httpContext, elapsed, ex) =>
        {
            if (ex is not null)
                return Serilog.Events.LogEventLevel.Error;

            if (httpContext.Response.StatusCode >= 500)
                return Serilog.Events.LogEventLevel.Error;

            if (httpContext.Response.StatusCode >= 400)
                return Serilog.Events.LogEventLevel.Warning;

            if (httpContext.Request.Path.StartsWithSegments("/health"))
                return Serilog.Events.LogEventLevel.Debug;

            return Serilog.Events.LogEventLevel.Information;
        };
    });
    app.UseRouting();
    app.UseCors("AllowFrontend");
    app.UseRateLimiter();
    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    app.UseHttpsRedirection();
    app.UseStaticFiles();
    app.UseAuthentication();
    app.UseAuthorization();

    // ── Live — is process alive? ──────────────────
    // No checks — if this responds the process is running
    // Load balancer uses this to know if app is alive
    app.MapHealthChecks("/health/live", new HealthCheckOptions
    {
        Predicate = _ => false, // run no checks — just return 200
        ResponseWriter = HealthCheckResponseWriter.WriteResponse
    }).DisableRateLimiting();
    // ── Ready — is everything connected? ─────────
    // Runs DB + disk + hangfire checks
    // Load balancer uses this before routing traffic
    app.MapHealthChecks("/health/ready", new HealthCheckOptions
    {
        Predicate = check => check.Tags.Contains("ready"),
        ResponseWriter = HealthCheckResponseWriter.WriteResponse
    }).DisableRateLimiting();

    // ── Detail — full report for internal monitoring
    // Protected — only authenticated admins
    app.MapHealthChecks("/health/detail", new HealthCheckOptions
    {
        Predicate = _ => true,
        ResponseWriter = HealthCheckResponseWriter.WriteResponse
    })
    .DisableRateLimiting()
    .RequireAuthorization(Policies.AdminAndUp);

    if (app.Environment.IsDevelopment())
    {
        app.UseHangfireDashboard("/jobs");
    }


    //app.UseHangfireDashboard("/jobs");
    //app.MapHangfireDashboard();

    // ── Schedule Hangfire Jobs ────────────────────────────
    if (!app.Environment.IsEnvironment("Testing"))
    {
        using var scope = app.Services.CreateScope();
        var jobService = scope.ServiceProvider
            .GetRequiredService<INotificationJobService>();
        jobService.ScheduleJobs();
    }

    // Apply general limit to all endpoints by default
    app.MapControllers();
      // .RequireRateLimiting(RateLimitPolicies.General);

    Log.Information("RealEstate API started successfully");
    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "RealEstate API failed to start");
    throw;
}
finally
{
    Log.CloseAndFlush();
}

// Required for WebApplicationFactory integration tests
public partial class Program { }