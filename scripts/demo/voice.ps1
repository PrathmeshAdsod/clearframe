$ErrorActionPreference = 'Stop'
$cfDirectory = Join-Path $PSScriptRoot '../../.work/demo'
New-Item -ItemType Directory -Path $cfDirectory -Force | Out-Null
$cfNarrator = New-Object -ComObject SAPI.SpVoice
$cfNarrator.Voice = @($cfNarrator.GetVoices() | Where-Object { $_.GetDescription() -like '*Zira*' })[0]
$cfNarrator.Rate = 0
$cfNarrator.Volume = 95
$cfLines = Get-Content -Raw (Join-Path $PSScriptRoot 'narration.json') | ConvertFrom-Json
foreach ($cfLine in $cfLines) {
    $cfStream = New-Object -ComObject SAPI.SpFileStream
    $cfStream.Open((Join-Path (Resolve-Path $cfDirectory) ($cfLine[0]+'.wav')), 3, $false)
    $cfNarrator.AudioOutputStream = $cfStream
    $null = $cfNarrator.Speak($cfLine[1])
    $cfStream.Close()
}
