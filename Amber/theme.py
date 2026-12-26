from pathlib import Path
import json,sys,re,tomllib,tempfile,os,ctypes
base=Path(__file__).resolve().parent
config=Path.home()/'.codex/config.toml'
backup=base/'original.json'
rx=re.compile(r'^\[desktop\.appearance(Light|Dark)ChromeTheme(?:\.[\w-]+)?\][ \t]*\r?$',re.M)
def extract(s):
    return [(m.start(),m.end()+len(re.split(r'(?m)^\[',s[m.end():],maxsplit=1)[0]),m[1]) for m in rx.finditer(s)]
def sections(s):
    return {v:''.join(s[a:b] for a,b,k in extract(s) if k==v) for v in ('Light','Dark')}
def theme(mode,accent,ink,surface,c,added,removed,skill):
    name='desktop.appearance'+mode+'ChromeTheme'
    return f'''[{name}]
accent = "{accent}"
accentSource = "custom"
contrast = {c}
ink = "{ink}"
opaqueWindows = false
surface = "{surface}"

[{name}.fonts]

[{name}.semanticColors]
diffAdded = "{added}"
diffRemoved = "{removed}"
skill = "{skill}"

'''
palette={'Light':theme('Light','#BA5736','#342F2B','#FAF8F3',39,'#24714F','#B43936','#79538B'),
'Dark':theme('Dark','#F19A72','#F2E8D9','#24211F',54,'#85D4A9','#FF9585','#CFACEE')}
def transform(s,target):

    for k in target:
        spans=[(a,b) for a,b,v in extract(s) if v==k]
        for a,b in reversed(spans):
            s=s[:a]+(target[k] if a==spans[0][0] else '')+s[b:]
        if not spans and target[k]:
            s+=('' if s.endswith('\n') else '\n')+target[k]
    return s
def run(action,path=config,bak=backup):
    raw=path.read_bytes()
    s=raw.decode('utf-8-sig')
    old=tomllib.loads(s)
    if action=='apply' and not bak.exists():
        with bak.open('x',encoding='utf8') as f:json.dump(sections(s),f,indent=2)
    orig=json.loads(bak.read_text('utf8'))
    assert set(orig)==set(palette)
    goal=orig if action=='restore' else palette
    result=transform(s,goal)
    new=tomllib.loads(result)
    for k in palette:
        key='appearance'+k+'ChromeTheme'
        expected=tomllib.loads(goal[k]).get('desktop',{}).get(key)
        if new.get('desktop',{}).pop(key,None)!=expected:raise ValueError('Unexpected theme structure')
        old.get('desktop',{}).pop(key,None)
    for obj in (new,old):
        if obj.get('desktop')=={}:obj.pop('desktop')
    if new!=old:raise ValueError('Unrelated changes detected')
    data=raw[:len(raw)-len(s.encode())]+result.encode()
    if data!=raw:
        with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
            f.write(data)
        try:
            if path.read_bytes()!=raw:raise RuntimeError('Settings changed. Retry.')
            os.replace(f.name,path)
        finally:Path(f.name).unlink(missing_ok=True)
    assert path.read_bytes()==data
    if action=='restore' and path==config and bak==backup:
        (base/'watch.token').unlink(missing_ok=True)
    print(action,'verified',list(sections(result)))
if __name__=='__main__':
    try:
        action=sys.argv[1]
        if action not in ('restore','apply'):raise ValueError(action)
        run(action)
        if action=='restore':
            import connect
            connect.remove_theme()
        msg=('已恢复安装前的浅色和深色主题。请完全退出客户端以关闭本次本地调试。' if action=='restore' else '已应用琥珀主题。')+'\n如果窗口没有刷新，请完全退出客户端，再从原来的图标打开。'
        if '--quiet' not in sys.argv:ctypes.windll.user32.MessageBoxW(None,msg,'Codex · 琥珀',64)
    except Exception as e:
        if '--quiet' not in sys.argv:ctypes.windll.user32.MessageBoxW(None,str(e),'主题切换失败',16)
        raise


