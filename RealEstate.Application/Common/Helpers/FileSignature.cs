namespace RealEstate.Application.Common.Helpers
{
    public static class FileSignature
    {
        // true when the file's first bytes match what its extension claims
        public static async Task<bool> MatchesAsync(
            Stream stream, string extension, CancellationToken ct)
        {
            var h = new byte[12];
            var read = 0;
            while (read < h.Length)
            {
                var n = await stream.ReadAsync(h.AsMemory(read), ct);
                if (n == 0) break;
                read += n;
            }
            if (stream.CanSeek) stream.Position = 0;

            return extension switch
            {
                ".jpg" or ".jpeg" => read >= 3 && h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF,
                ".png" => read >= 4 && h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47,
                ".webp" => read >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                                      && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P',
                ".pdf" => read >= 4 && h[0] == '%' && h[1] == 'P' && h[2] == 'D' && h[3] == 'F',
                ".mp4" => read >= 8 && h[4] == 'f' && h[5] == 't' && h[6] == 'y' && h[7] == 'p',
                _ => false
            };
        }
    }
}