import os, sys
import json, subprocess
from pathlib import Path
BASE=Path(__file__).resolve().parent
def start():
    ps=Path('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe')
    script=r"""
    $ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
    $app=Join-Path (Get-AppxPackage -Name OpenAI.Codex).InstallLocation 'app\ChatGPT.exe'
    $runtime=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1
    $node=Join-Path $runtime.InstallLocation 'dependencies\node\bin\node.exe'
    $main=Get-CimInstance Win32_Process -Filter "Name='ChatGPT.exe'" | Where-Object {$_.ExecutablePath -eq $app -and $_.CommandLine -notlike '*--type=*'} | Select-Object -First 1
    if($main.CommandLine -match '--remote-debugging-address=127\.0\.0\.1( |$)' -and $main.CommandLine -match '--remote-debugging-port=(\d+)'){
        @{port=[int]$Matches[1];node=$node} | ConvertTo-Json -Compress
    }"""
    raw=subprocess.check_output([str(ps),'-NoProfile','-NonInteractive','-Command',script],stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW,timeout=16)
    if not raw.strip():return None
    result=json.loads(raw)
    return subprocess.Popen([result['node'],str(BASE/'bridge.mjs'),str(result['port'])],
        env={**os.environ,'AMBER_PYTHON':sys.executable},creationflags=subprocess.CREATE_NO_WINDOW,stdin=subprocess.PIPE,stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,text=True,encoding='utf8',bufsize=1)
def send(p,record):
    if p is None or p.poll() is not None:return False
    p.stdin.write(json.dumps(record)+'\n')
    p.stdin.flush()
    return p.stdout.readline().strip()=='ok'
def close(p):
    if p is None:return
    try:
        p.stdin.close()
        p.wait(timeout=3)
    except Exception:
        if p.poll() is None:p.kill()
def remove_theme():
    proc=None
    try:
        proc=start()
        return send(proc,{'remove':True})
    except Exception:return False
    finally:close(proc)
