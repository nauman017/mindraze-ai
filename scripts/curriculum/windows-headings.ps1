param([Parameter(Mandatory=$true)][string]$ImageDirectory, [Parameter(Mandatory=$true)][string]$OutputFile)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
function AwaitResult($operation, $type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($operation))
  $task.GetAwaiter().GetResult()
}
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (!$engine) { throw 'Install the English OCR language pack in Windows.' }
$writer = [IO.StreamWriter]::new($OutputFile, $false, [Text.UTF8Encoding]::new($false))
$writer.AutoFlush = $true
try {
  Get-ChildItem -LiteralPath $ImageDirectory -Filter '*.jpg' | Sort-Object { [int]$_.BaseName } | ForEach-Object {
    $page = [int]$_.BaseName
    $file = AwaitResult ([Windows.Storage.StorageFile]::GetFileFromPathAsync($_.FullName)) ([Windows.Storage.StorageFile])
    $stream = AwaitResult ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    try {
      $decoder = AwaitResult ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
      $bitmap = AwaitResult ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
      try {
        $result = AwaitResult ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
        $lines = @($result.Lines)
        for ($index = 0; $index -lt $lines.Count; $index++) {
          $line = $lines[$index]
          if ($line.Text -notmatch '^\s*\d{1,2}\s*[.·]\s*\d+(?:\s*[.·]\s*\d+)*\s*[:\s-]+\p{L}') { continue }
          $next = if ($index + 1 -lt $lines.Count) { $lines[$index + 1].Text } else { '' }
          $writer.WriteLine((@{ page = $page; heading = $line.Text; next = $next } | ConvertTo-Json -Compress))
        }
      } finally { $bitmap.Dispose() }
    } finally { $stream.Dispose() }
  }
} finally { $writer.Dispose() }
