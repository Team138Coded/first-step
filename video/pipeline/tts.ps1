# Speaks each { text, out } in a JSON list to a WAV file with a local Windows voice. No network.
param([string]$List, [string]$Voice, [int]$Rate = 0)
Add-Type -AssemblyName System.Speech
$items = Get-Content -Raw -Encoding UTF8 $List | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice($Voice)
$synth.Rate = $Rate
$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(44100, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($item in $items) {
  $synth.SetOutputToWaveFile($item.out, $format)
  $synth.Speak($item.text)
  $synth.SetOutputToNull()
}
$synth.Dispose()
