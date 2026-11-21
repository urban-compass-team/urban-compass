# بوصلة العمران — خادم محلي بسيط بدون أي متطلبات (PowerShell فقط)
# يخدم مجلد dist على http://localhost:8765/ ويفتح المتصفح.
param([int]$Port = 8765)
$ErrorActionPreference = "Stop"
$root = Join-Path $PSScriptRoot "dist"
$mime = @{ ".html"="text/html; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".css"="text/css; charset=utf-8";
           ".json"="application/json"; ".geojson"="application/geo+json"; ".png"="image/png"; ".svg"="image/svg+xml"; ".ico"="image/x-icon" }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  Write-Host "Port $Port is busy - the map may already be running. Opening it..." -ForegroundColor Yellow
  Start-Process "http://localhost:$Port/"; exit
}
Write-Host "Urban Compass map:  http://localhost:$Port/   (close this window to stop)" -ForegroundColor Green
Start-Process "http://localhost:$Port/"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart("/"))
    if ($path -eq "") { $path = "index.html" }
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))
    if (-not $file.StartsWith([IO.Path]::GetFullPath($root)) -or -not (Test-Path $file -PathType Leaf)) {
      $ctx.Response.StatusCode = 404; $b = [Text.Encoding]::UTF8.GetBytes("not found")
    } else {
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = $(if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" })
      $ctx.Response.Headers.Add("Cache-Control", "no-cache")
      $b = [IO.File]::ReadAllBytes($file)
    }
    $ctx.Response.ContentLength64 = $b.Length
    $ctx.Response.OutputStream.Write($b, 0, $b.Length)
  } catch { } finally { $ctx.Response.OutputStream.Close() }
}
