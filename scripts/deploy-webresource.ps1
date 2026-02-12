<#
.SYNOPSIS
  Deploy Angular SPA as Dataverse Web Resources.

.DESCRIPTION
  Builds the Angular app with the webresource configuration, then uploads
  each output file to Dataverse as a web resource using the Web API.

.PARAMETER SolutionUniqueName
  The unique name of the Dataverse solution to add web resources to.

.PARAMETER PublisherPrefix
  The publisher prefix used for web resource naming.

.PARAMETER EnvironmentUrl
  The Dataverse environment URL (e.g. https://orgb19628c5.crm4.dynamics.com).

.PARAMETER SkipBuild
  Skip the Angular build step (use existing dist output).

.EXAMPLE
  .\deploy-webresource.ps1
  .\deploy-webresource.ps1 -SkipBuild
  .\deploy-webresource.ps1 -SolutionUniqueName "MyCustomSolution" -PublisherPrefix "pub"
#>

param(
  [string]$SolutionUniqueName = "ContactsApp",
  [string]$PublisherPrefix = "errea",
  [string]$EnvironmentUrl = "https://orgb19628c5.crm4.dynamics.com",
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$AppName = "contactsapp"
$WebResourcePrefix = "${PublisherPrefix}_/${AppName}"
$DistPath = Join-Path $PSScriptRoot "..\dist\poc-powerapp-angular\browser"

# --- Step 1: Build ---
if (-not $SkipBuild) {
  Write-Host "`n=== Building Angular app (webresource config) ===" -ForegroundColor Cyan
  Push-Location (Join-Path $PSScriptRoot "..")
  try {
    npm run build:webresource
    if ($LASTEXITCODE -ne 0) { throw "Build failed." }
  } finally {
    Pop-Location
  }
}

if (-not (Test-Path $DistPath)) {
  throw "Dist folder not found at $DistPath. Run a build first."
}

# --- Step 2: Get auth token via pac CLI ---
Write-Host "`n=== Getting auth token ===" -ForegroundColor Cyan
$tokenOutput = pac auth token --environment $EnvironmentUrl 2>&1
if ($LASTEXITCODE -ne 0) {
  throw "Failed to get auth token. Run 'pac auth create --url $EnvironmentUrl' first.`n$tokenOutput"
}
$token = ($tokenOutput | Select-String -Pattern "^[A-Za-z0-9+/=]" | Select-Object -Last 1).ToString().Trim()
if (-not $token) {
  throw "Could not parse token from pac output."
}

$headers = @{
  "Authorization" = "Bearer $token"
  "OData-MaxVersion" = "4.0"
  "OData-Version" = "4.0"
  "Accept" = "application/json"
  "Content-Type" = "application/json"
}

$apiBase = "$EnvironmentUrl/api/data/v9.2"

# --- Helper: detect web resource type ---
function Get-WebResourceType([string]$fileName) {
  $ext = [System.IO.Path]::GetExtension($fileName).ToLower()
  switch ($ext) {
    ".html" { return 1 }
    ".css"  { return 2 }
    ".js"   { return 3 }
    ".xml"  { return 4 }
    ".png"  { return 5 }
    ".jpg"  { return 6 }
    ".gif"  { return 7 }
    ".xap"  { return 8 }
    ".xsl"  { return 9 }
    ".ico"  { return 10 }
    ".svg"  { return 11 }
    ".resx" { return 12 }
    ".woff" { return 3 }   # treat fonts as script type (binary-safe)
    ".woff2"{ return 3 }
    ".ttf"  { return 3 }
    ".eot"  { return 3 }
    default { return 3 }   # fallback to script
  }
}

# --- Step 3: Upload files ---
Write-Host "`n=== Uploading web resources ===" -ForegroundColor Cyan

$files = Get-ChildItem -Path $DistPath -Recurse -File
$uploadedIds = @()

foreach ($file in $files) {
  $relativePath = $file.FullName.Substring($DistPath.Length + 1).Replace("\", "/")
  $webResourceName = "${WebResourcePrefix}/${relativePath}"
  $displayName = $relativePath

  $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
  $base64 = [System.Convert]::ToBase64String($bytes)
  $wrType = Get-WebResourceType $file.Name

  # Check if web resource already exists
  $filterName = [Uri]::EscapeDataString($webResourceName)
  $checkUrl = "${apiBase}/webresourceset?`$filter=name eq '${filterName}'&`$select=webresourceid,name"
  try {
    $existing = Invoke-RestMethod -Uri $checkUrl -Headers $headers -Method Get
  } catch {
    Write-Warning "Failed to check existing resource '$webResourceName': $_"
    continue
  }

  $body = @{
    content = $base64
    displayname = $displayName
    name = $webResourceName
    webresourcetype = $wrType
  } | ConvertTo-Json

  if ($existing.value.Count -gt 0) {
    # Update existing
    $wrId = $existing.value[0].webresourceid
    $updateUrl = "${apiBase}/webresourceset(${wrId})"
    Write-Host "  UPDATE: $webResourceName" -ForegroundColor Yellow
    Invoke-RestMethod -Uri $updateUrl -Headers $headers -Method Patch -Body $body | Out-Null
    $uploadedIds += $wrId
  } else {
    # Create new
    Write-Host "  CREATE: $webResourceName" -ForegroundColor Green
    $result = Invoke-RestMethod -Uri "${apiBase}/webresourceset" -Headers $headers -Method Post -Body $body
    $wrId = $result.webresourceid
    $uploadedIds += $wrId
  }
}

Write-Host "`nUploaded $($uploadedIds.Count) web resources." -ForegroundColor Cyan

# --- Step 4: Add to solution ---
Write-Host "`n=== Adding web resources to solution '$SolutionUniqueName' ===" -ForegroundColor Cyan

foreach ($wrId in $uploadedIds) {
  $addBody = @{
    ComponentId = $wrId
    ComponentType = 61  # WebResource
    SolutionUniqueName = $SolutionUniqueName
    AddRequiredComponents = $false
  } | ConvertTo-Json

  try {
    Invoke-RestMethod -Uri "${apiBase}/AddSolutionComponent" -Headers $headers -Method Post -Body $addBody | Out-Null
  } catch {
    # Ignore if already in solution
    if ($_.Exception.Response.StatusCode -ne 400) {
      Write-Warning "Failed to add $wrId to solution: $_"
    }
  }
}

# --- Step 5: Publish ---
Write-Host "`n=== Publishing all customizations ===" -ForegroundColor Cyan

$publishBody = @{
  ParameterXml = "<importexportxml><webresources><webresource></webresource></webresources></importexportxml>"
} | ConvertTo-Json

Invoke-RestMethod -Uri "${apiBase}/PublishAllXml" -Headers $headers -Method Post | Out-Null

Write-Host "`n=== Deployment complete! ===" -ForegroundColor Green
Write-Host "Open: $EnvironmentUrl/WebResources/${WebResourcePrefix}/index.html" -ForegroundColor White
