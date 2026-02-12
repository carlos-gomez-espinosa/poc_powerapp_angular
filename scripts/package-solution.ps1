<#
.SYNOPSIS
  Package the Angular build as a Dataverse solution zip for import via Maker Portal.

.DESCRIPTION
  Builds the Angular app with webresource config, then generates a Dataverse
  unmanaged solution zip containing all output files as web resources.
  Import the zip at: make.powerapps.com > Solutions > Import.

.PARAMETER Version
  Solution version (default: 1.0.0.0). Bump on each re-deploy.

.PARAMETER SkipBuild
  Skip the Angular build step (reuse existing dist output).

.EXAMPLE
  .\package-solution.ps1
  .\package-solution.ps1 -SkipBuild
  .\package-solution.ps1 -Version "1.1.0.0"
#>

param(
  [string]$SolutionUniqueName = "ContactsApp",
  [string]$SolutionDisplayName = "Contacts App",
  [string]$Version = "1.0.0.0",
  [string]$PublisherPrefix = "errea",
  [string]$PublisherUniqueName = "errea",
  [string]$PublisherDisplayName = "Errea",
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression

$AppName = "contactsapp"
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$DistPath = Join-Path $ProjectRoot "dist\poc-powerapp-angular\browser"
$OutputZip = Join-Path $ProjectRoot "ContactsApp_solution.zip"

# ── Step 1: Build ────────────────────────────────────────────────────────────
if (-not $SkipBuild) {
  Write-Host "`n=== Building Angular app (webresource config) ===" -ForegroundColor Cyan
  Push-Location $ProjectRoot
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

# ── Helpers ──────────────────────────────────────────────────────────────────

function New-DeterministicGuid([string]$name) {
  $md5 = [System.Security.Cryptography.MD5]::Create()
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($name)
  $hash = $md5.ComputeHash($bytes)
  $guid = [guid]::new(
    [BitConverter]::ToInt32($hash, 0),
    [BitConverter]::ToInt16($hash, 4),
    [BitConverter]::ToInt16($hash, 6),
    $hash[8], $hash[9], $hash[10], $hash[11],
    $hash[12], $hash[13], $hash[14], $hash[15]
  )
  return "{$($guid.ToString().ToLower())}"
}

function Get-WebResourceType([string]$fileName) {
  switch ([IO.Path]::GetExtension($fileName).ToLower()) {
    ".html" { 1 }
    ".css"  { 2 }
    ".js"   { 3 }
    ".xml"  { 4 }
    ".png"  { 5 }
    ".jpg"  { 6 }
    ".jpeg" { 6 }
    ".gif"  { 7 }
    ".ico"  { 10 }
    ".svg"  { 11 }
    default { 3 }
  }
}

function Add-ZipEntry($zip, [string]$entryName, [byte[]]$bytes) {
  $entry = $zip.CreateEntry($entryName, [System.IO.Compression.CompressionLevel]::Optimal)
  $stream = $entry.Open()
  $stream.Write($bytes, 0, $bytes.Length)
  $stream.Close()
}

function Add-ZipTextEntry($zip, [string]$entryName, [string]$text) {
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($text)
  Add-ZipEntry $zip $entryName $bytes
}

# ── Step 2: Collect files ────────────────────────────────────────────────────
Write-Host "`n=== Processing files ===" -ForegroundColor Cyan

$distFullPath = (Resolve-Path $DistPath).Path
$files = Get-ChildItem -Path $distFullPath -Recurse -File
$wrList = @()

foreach ($file in $files) {
  $rel = $file.FullName.Substring($distFullPath.Length + 1).Replace("\", "/")
  $wrName = "${PublisherPrefix}_/${AppName}/${rel}"
  $sanitized = $wrName.Replace("/", "_")
  $wrId = New-DeterministicGuid $wrName
  $wrType = Get-WebResourceType $file.Name

  $wrList += [PSCustomObject]@{
    Id            = $wrId
    Name          = $wrName
    DisplayName   = $rel
    Type          = $wrType
    SanitizedFile = $sanitized
    SourcePath    = $file.FullName
  }

  Write-Host "  $wrName (type=$wrType)" -ForegroundColor Green
}

Write-Host "`n  Total: $($wrList.Count) web resources" -ForegroundColor White

# ── Step 3: Generate XML ────────────────────────────────────────────────────

$contentTypesXml = @'
<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="xml" ContentType="application/xml" />
  <Default Extension="html" ContentType="application/octet-stream" />
  <Default Extension="htm" ContentType="application/octet-stream" />
  <Default Extension="css" ContentType="application/octet-stream" />
  <Default Extension="js" ContentType="application/octet-stream" />
  <Default Extension="ico" ContentType="application/octet-stream" />
  <Default Extension="svg" ContentType="application/octet-stream" />
  <Default Extension="png" ContentType="application/octet-stream" />
  <Default Extension="jpg" ContentType="application/octet-stream" />
  <Default Extension="gif" ContentType="application/octet-stream" />
  <Default Extension="woff" ContentType="application/octet-stream" />
  <Default Extension="woff2" ContentType="application/octet-stream" />
  <Default Extension="ttf" ContentType="application/octet-stream" />
  <Default Extension="eot" ContentType="application/octet-stream" />
</Types>
'@

# Root components for solution.xml
$rootComponentsXml = ($wrList | ForEach-Object {
  $escaped = [System.Security.SecurityElement]::Escape($_.Name)
  "      <RootComponent type=`"61`" id=`"$($_.Id)`" schemaName=`"$escaped`" behavior=`"0`" />"
}) -join "`n"

$solutionXml = @"
<?xml version="1.0" encoding="utf-8"?>
<ImportExportXml version="9.2.24124.203" SolutionPackageVersion="9.2" languagecode="1033" generatedBy="CrmLive" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <SolutionManifest>
    <UniqueName>$SolutionUniqueName</UniqueName>
    <LocalizedNames>
      <LocalizedName description="$SolutionDisplayName" languagecode="1033" />
    </LocalizedNames>
    <Descriptions />
    <Version>$Version</Version>
    <Managed>0</Managed>
    <Publisher>
      <UniqueName>$PublisherUniqueName</UniqueName>
      <LocalizedNames>
        <LocalizedName description="$PublisherDisplayName" languagecode="1033" />
      </LocalizedNames>
      <Descriptions />
      <EMailAddress xsi:nil="true" />
      <SupportingWebsiteUrl xsi:nil="true" />
      <CustomizationPrefix>$PublisherPrefix</CustomizationPrefix>
      <CustomizationOptionValuePrefix>10000</CustomizationOptionValuePrefix>
      <Addresses>
        <Address>
          <AddressNumber>1</AddressNumber>
          <AddressTypeCode>1</AddressTypeCode>
          <City xsi:nil="true" />
          <County xsi:nil="true" />
          <Country xsi:nil="true" />
          <Fax xsi:nil="true" />
          <FreightTermsCode xsi:nil="true" />
          <ImportSequenceNumber xsi:nil="true" />
          <Latitude xsi:nil="true" />
          <Line1 xsi:nil="true" />
          <Line2 xsi:nil="true" />
          <Line3 xsi:nil="true" />
          <Longitude xsi:nil="true" />
          <Name xsi:nil="true" />
          <PostalCode xsi:nil="true" />
          <PostOfficeBox xsi:nil="true" />
          <PrimaryContactName xsi:nil="true" />
          <ShippingMethodCode>1</ShippingMethodCode>
          <StateOrProvince xsi:nil="true" />
          <Telephone1 xsi:nil="true" />
          <Telephone2 xsi:nil="true" />
          <Telephone3 xsi:nil="true" />
          <TimeZoneRuleVersionNumber>0</TimeZoneRuleVersionNumber>
          <UPSZone xsi:nil="true" />
          <UTCOffset>0</UTCOffset>
          <UTCConversionTimeZoneCode xsi:nil="true" />
        </Address>
        <Address>
          <AddressNumber>2</AddressNumber>
          <AddressTypeCode>1</AddressTypeCode>
          <City xsi:nil="true" />
          <County xsi:nil="true" />
          <Country xsi:nil="true" />
          <Fax xsi:nil="true" />
          <FreightTermsCode xsi:nil="true" />
          <ImportSequenceNumber xsi:nil="true" />
          <Latitude xsi:nil="true" />
          <Line1 xsi:nil="true" />
          <Line2 xsi:nil="true" />
          <Line3 xsi:nil="true" />
          <Longitude xsi:nil="true" />
          <Name xsi:nil="true" />
          <PostalCode xsi:nil="true" />
          <PostOfficeBox xsi:nil="true" />
          <PrimaryContactName xsi:nil="true" />
          <ShippingMethodCode>1</ShippingMethodCode>
          <StateOrProvince xsi:nil="true" />
          <Telephone1 xsi:nil="true" />
          <Telephone2 xsi:nil="true" />
          <Telephone3 xsi:nil="true" />
          <TimeZoneRuleVersionNumber>0</TimeZoneRuleVersionNumber>
          <UPSZone xsi:nil="true" />
          <UTCOffset>0</UTCOffset>
          <UTCConversionTimeZoneCode xsi:nil="true" />
        </Address>
      </Addresses>
    </Publisher>
    <RootComponents>
$rootComponentsXml
    </RootComponents>
    <MissingDependencies />
  </SolutionManifest>
</ImportExportXml>
"@

# Web resource entries for customizations.xml
$wrEntriesXml = ($wrList | ForEach-Object {
  $escapedName = [System.Security.SecurityElement]::Escape($_.Name)
  $escapedDisplay = [System.Security.SecurityElement]::Escape($_.DisplayName)
  @"
      <WebResource>
        <WebResourceId>$($_.Id)</WebResourceId>
        <Name>$escapedName</Name>
        <DisplayName>$escapedDisplay</DisplayName>
        <WebResourceType>$($_.Type)</WebResourceType>
        <IntroducedVersion>$Version</IntroducedVersion>
        <IsEnabledForMobileClient>0</IsEnabledForMobileClient>
        <IsAvailableForMobileOffline>0</IsAvailableForMobileOffline>
        <IsCustomizable>1</IsCustomizable>
        <CanBeDeleted>1</CanBeDeleted>
        <IsHidden>0</IsHidden>
        <FileName>/WebResources/$($_.SanitizedFile)</FileName>
      </WebResource>
"@
}) -join "`n"

$customizationsXml = @"
<?xml version="1.0" encoding="utf-8"?>
<ImportExportXml xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <WebResources>
$wrEntriesXml
  </WebResources>
</ImportExportXml>
"@

# ── Step 4: Create solution zip ──────────────────────────────────────────────
Write-Host "`n=== Creating solution zip ===" -ForegroundColor Cyan

if (Test-Path $OutputZip) { Remove-Item $OutputZip -Force }

$zipStream = [System.IO.File]::Create($OutputZip)
$zip = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create)

Add-ZipTextEntry $zip "[Content_Types].xml" $contentTypesXml
Add-ZipTextEntry $zip "solution.xml" $solutionXml
Add-ZipTextEntry $zip "customizations.xml" $customizationsXml

# Cache-busting: append ?v=<timestamp> to .js and .css references in index.html
$cacheBuster = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()

foreach ($wr in $wrList) {
  $entryName = "WebResources/$($wr.SanitizedFile)"
  if ($wr.DisplayName -eq "index.html") {
    $htmlContent = [System.IO.File]::ReadAllText($wr.SourcePath)
    $htmlContent = $htmlContent -replace '(\.js)"', ('.js?v=' + $cacheBuster + '"')
    $htmlContent = $htmlContent -replace '(\.css)"', ('.css?v=' + $cacheBuster + '"')
    $htmlBytes = [System.Text.Encoding]::UTF8.GetBytes($htmlContent)
    Add-ZipEntry $zip $entryName $htmlBytes
    Write-Host "  Cache-bust index.html (v=$cacheBuster)" -ForegroundColor Yellow
  } else {
    $fileBytes = [System.IO.File]::ReadAllBytes($wr.SourcePath)
    Add-ZipEntry $zip $entryName $fileBytes
  }
}

$zip.Dispose()
$zipStream.Close()

$zipSize = (Get-Item $OutputZip).Length / 1KB
Write-Host "`n=== Done! ===" -ForegroundColor Green
Write-Host "Solution zip: $OutputZip ($([math]::Round($zipSize, 1)) KB)" -ForegroundColor White
Write-Host "`nTo import:" -ForegroundColor Yellow
Write-Host "  1. Go to https://make.powerapps.com" -ForegroundColor White
Write-Host "  2. Solutions > Import solution" -ForegroundColor White
Write-Host "  3. Browse > select ContactsApp_solution.zip" -ForegroundColor White
Write-Host "  4. Next > Import" -ForegroundColor White
