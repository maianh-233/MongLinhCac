# Đọc danh sách câu bằng giọng tiếng Việt có sẵn của Windows (Microsoft An) và lưu mỗi câu thành một file WAV.
# Không dùng AI hay dịch vụ online: đây là bộ đọc chạy offline của Windows.
# Dùng bởi src/app/api/admin/tts/route.ts. Chạy tay để thử:
#   powershell -File scripts/tts-windows.ps1 -InFile cau.json -OutDir out -Rate 1
# cau.json là mảng chuỗi UTF-8, ví dụ ["Câu một.", "Câu hai."] -> out/0.wav, out/1.wav
param(
  [Parameter(Mandatory = $true)][string]$InFile,
  [Parameter(Mandatory = $true)][string]$OutDir,
  [double]$Rate = 1.0
)
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

# Biến lời gọi bất đồng bộ của WinRT thành Task của .NET để chờ được trong PowerShell
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]
function Wait-WinRt($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait() | Out-Null
  $task.Result
}

$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'vi*' } | Select-Object -First 1
if (-not $voice) {
  [Console]::Error.WriteLine('NO_VI_VOICE')
  exit 2
}

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = $voice
$synth.Options.SpeakingRate = [Math]::Min(3.0, [Math]::Max(0.5, $Rate))

# PowerShell 5.1 trả cả mảng JSON về như một phần tử duy nhất, nên duyệt lại từng phần tử
$parsed = ConvertFrom-Json -InputObject ([System.IO.File]::ReadAllText($InFile, [System.Text.Encoding]::UTF8))
$texts = New-Object System.Collections.Generic.List[string]
foreach ($t in $parsed) { $texts.Add([string]$t) }
for ($i = 0; $i -lt $texts.Count; $i++) {
  $stream = Wait-WinRt ($synth.SynthesizeTextToStreamAsync([string]$texts[$i])) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $size = [uint32]$stream.Size
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Wait-WinRt ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  [System.IO.File]::WriteAllBytes((Join-Path $OutDir "$i.wav"), $bytes)
  $reader.Dispose()
  $stream.Dispose()
}
