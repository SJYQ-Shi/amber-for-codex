import os, sys
import subprocess,ctypes,sys,json
from pathlib import Path
from theme import run,base
def info():
    script=r"""$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
    $app=(Get-AppxPackage -Name OpenAI.Codex).InstallLocation
    $runtime=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1
    $hostPath=Join-Path $app 'app\ChatGPT.exe'
    $nodePath=Join-Path $runtime.InstallLocation 'dependencies\node\bin\node.exe'
    $active=@(Get-Process -Name ChatGPT -ErrorAction SilentlyContinue | Where-Object {$_.Path -eq $hostPath}).Count
    @{exe=$hostPath;node=$nodePath;running=$active} | ConvertTo-Json -Compress"""
    ps=Path('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe')
    result=json.loads(subprocess.check_output([str(ps),'-NoProfile','-NonInteractive','-Command',script],creationflags=subprocess.CREATE_NO_WINDOW,timeout=20))
    for k in ('exe','node'):
        if not Path(result[k]).is_file():raise FileNotFoundError(result[k])
    return result
if __name__=='__main__':
    try:
        a=info()
        if '--check' in sys.argv:
            print(a);sys.exit(0)
        if a['running']:
            raise RuntimeError('请先保存工作并完全退出 Codex，再运行 Start.cmd 启动。现有窗口没有被关闭。')
        run('apply')
        status=subprocess.run([a['node'],str(base/'glass.mjs'),a['exe']],env={**os.environ,'AMBER_PYTHON':sys.executable},creationflags=subprocess.CREATE_NO_WINDOW,timeout=45)
        if status.returncode:raise RuntimeError('没有检测到可用的玻璃界面。原生暖色主题已保留。请完全退出 Codex 并从原图标重开，以结束本次本地调试。')
    except Exception as e:
        if '--check' in sys.argv:raise
        ctypes.windll.user32.MessageBoxW(None,str(e),'Codex · 琥珀玻璃',48)

