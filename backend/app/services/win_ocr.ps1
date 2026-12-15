param(
    [Parameter(ValueFromRemainingArguments=$true)]
    [string[]]$ImagePaths
)

$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

Function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {
    $lang = [Windows.Globalization.Language]::new("en-US")
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
}

$outputList = New-Object System.Collections.ArrayList

foreach ($imgPath in $ImagePaths) {
    $lines = New-Object System.Collections.ArrayList
    if ($null -ne $engine -and (Test-Path $imgPath)) {
        try {
            $fullPath = [System.IO.Path]::GetFullPath($imgPath)
            $fs = [System.IO.File]::OpenRead($fullPath)
            try {
                $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($fs)
                $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
                $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
                $ocrRes = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
                if ($null -ne $ocrRes) {
                    foreach ($line in $ocrRes.Lines) {
                        $null = $lines.Add($line.Text)
                    }
                }
            } finally {
                $fs.Dispose()
            }
        } catch {
            # Ignore single variant errors
        }
    }
    $null = $outputList.Add(@{ path = $imgPath; lines = @($lines) })
}

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
ConvertTo-Json -InputObject @($outputList) -Depth 5 -Compress
