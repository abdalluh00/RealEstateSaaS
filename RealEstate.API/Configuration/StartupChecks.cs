namespace RealEstate.API.Configuration
{
    public static class StartupChecks
    {
        public static void EnsureConfigured(IConfiguration config, IHostEnvironment env)
        {
            var problems = new List<string>();

            var key = config["Jwt:Key"];
            if (string.IsNullOrWhiteSpace(key))
                problems.Add("Jwt:Key is missing");
            else if (key.Length < 32)
                problems.Add("Jwt:Key must be at least 32 characters");
            else if (key.Contains("YourSuperSecret", StringComparison.OrdinalIgnoreCase))
                problems.Add("Jwt:Key is still the placeholder from the repository");

            if (string.IsNullOrWhiteSpace(config.GetConnectionString("DefaultConnection")))
                problems.Add("ConnectionStrings:DefaultConnection is missing");

           

            // only a real deployment needs real Twilio credentials and a CORS allow-list
            if (!env.IsDevelopment() && !env.IsEnvironment("Testing"))
            {
                var token = config["Twilio:AuthToken"];
                if (string.IsNullOrWhiteSpace(token) || token.StartsWith("YOUR_") || token.StartsWith("dev-"))
                    problems.Add("Twilio credentials are missing or still placeholders");

                if ((config.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? []).Length == 0)
                    problems.Add("Cors:AllowedOrigins must list the frontend origin");

                if (string.IsNullOrWhiteSpace(config["Frontend:BaseUrl"]))
                    problems.Add("Frontend:BaseUrl must be the public URL of the web app (it is used in invitation links)");
            }

            if (problems.Count > 0)
                throw new InvalidOperationException(
                    "Startup configuration is incomplete:\n - " + string.Join("\n - ", problems) +
                    "\nSet secrets with 'dotnet user-secrets' (development) or environment variables (production).");
        }
    }
}