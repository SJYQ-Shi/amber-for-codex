"""Local Amber controls. Preview via the existing launcher only, persist on Save."""
import ctypes, json, os, queue, tempfile, threading
from pathlib import Path
import tkinter as tk
from tkinter import messagebox
import connect

FOLDER=Path(__file__).resolve().parent
FILE=FOLDER/'preferences.json'
FIELDS=[
 ('glass','玻璃不透明度',55,100,'%'),('blur','背景模糊',0,40,' px'),
 ('warm','暖色浓度',0,24,'%'),('round','输入框圆角',14,34,' px'),
 ('light','边缘光强度',0,120,'%'),('speed','动画速度',60,150,'%')]
PRESETS={'轻透':(69,31,3,28,76,100),'均衡':(86,22,6,25,90,100),'暖纸':(98,8,16,20,52,85)}
FEATURES=[
 ('focus','沉浸阅读','滚动长对话或输入时减弱侧栏和顶栏'),
 ('timeline','时间轴与目录','右侧提问刻度和附近回复的小节'),
 ('marker','侧栏选中指示条','相邻会话之间平滑移动，悬停看长标题'),
 ('fold','长代码折叠按钮','默认展开，可手动收起较长的代码'),
 ('watch','窗口自动修复','仅本次玻璃版运行期间检查，保存后生效'),
 ('classic','使用 5.0 版外观','切回上一版，暂停上面四项阅读功能')]
EFFECTS=[
 ('ultra','◆   Astra Ultra','金色斜切光与棱角输入框'),
 ('persistent','∞   Astra 持续','梅紫双环、沿边流光与圆润输入框'),
 ('warning','⚠   完全访问警示','赤红边框、扫描光和两侧警示灯')]
def featureDefaults():
    return {k:int(k!='classic') for k,*_ in FEATURES+EFFECTS}
def preset(name):return {f[0]:v for f,v in zip(FIELDS,PRESETS[name])}
def load(path):
    d={**preset('均衡'),**featureDefaults()}
    try:
        values=json.loads(path.read_text('utf8'))
        for k,_,lo,hi,_ in FIELDS:
            if type(values.get(k)) is int:d[k]=max(lo,min(hi,values[k]))
        for k,*_ in FEATURES+EFFECTS:
            if values.get(k) in (0,1):d[k]=int(values[k])
    except (ValueError,AttributeError,OSError):pass
    return d
def save(path,data):
    with tempfile.NamedTemporaryFile('w',dir=path.parent,encoding='utf8',delete=False) as f:
        json.dump(data,f,indent=2)
    try:os.replace(f.name,path)
    finally:Path(f.name).unlink(missing_ok=True)

class Link:
    def __init__(self):
        self.jobs=queue.Queue()
        self.result=queue.Queue()
        threading.Thread(target=self.worker,daemon=True).start()
    def worker(self):
        proc=None
        try:
            try:proc=connect.start()
            except Exception:pass
            while True:
                job=self.jobs.get()
                while not self.jobs.empty() and not job[2] and not (job[1].get('repair') or job[1].get('commit')):job=self.jobs.get()
                n,data,stop=job
                if data.get('repair'):
                    connect.close(proc)
                    try:proc=connect.start()
                    except Exception:proc=None
                try:ok=connect.send(proc,data)
                except Exception:ok=False
                self.result.put((n,ok))
                if stop:break
        finally:connect.close(proc)

BG='#f6f2eb'; PAPER='#fffdfa'; INK='#392d26'; MUTED='#786657'; COPPER='#a74b2a'; EDGE='#e7ddd0'
class Panel:
    def __init__(self,root,link,path=FILE):
        self.root,self.link,self.path=root,link,path
        self.orig=load(path);self.val=self.orig.copy()
        self.reading=False;self.effects=False;self.request=0
        self.pending=None;self.seq=0;self.exiting=False;self.online=None;self.focus=-1;self.drag=None
        self.status='正在连接琥珀窗口…'
        root.title('琥珀  ·  主题控制中心')
        root.resizable(False,False);root.configure(bg=BG)
        try:root.iconbitmap(str(FOLDER/'amber.ico'))
        except tk.TclError:pass
        self.s=min(max(1,root.winfo_fpixels('1i')/96),(root.winfo_screenheight()-108)/588,(root.winfo_screenwidth()-24)/406)
        self.unit=lambda v:round(v*self.s)
        w,h=self.unit(406),self.unit(588)
        root.geometry(f'{w}x{h}+{max(5,root.winfo_screenwidth()-w-self.unit(32))}+{max(4,(root.winfo_screenheight()-h)//2-16)}')
        self.c=tk.Canvas(root,bg=BG,highlightthickness=0,width=w,height=h)
        self.c.pack(fill='both',expand=True)
        self.c.bind('<Button-1>',self.hit);self.c.bind('<B1-Motion>',self.move)
        self.c.bind('<ButtonRelease-1>',self.release);self.c.bind('<Motion>',self.hover)
        root.bind('<Key>',self.key);root.protocol('WM_DELETE_WINDOW',self.quit)
        self.draw();self.push();root.after(55,self.check)
    def rect(self,x,y,w,h,r,bg):
        a,b,c,d=x+r,y+r,x+w-r,y+h-r
        coords=(a,y,c,y,x+w,y,x+w,b,x+w,d,x+w,y+h,c,y+h,a,y+h,x,y+h,x,d,x,b,x,y)
        self.c.create_polygon(*map(self.unit,coords),smooth=True,splinesteps=20,fill=bg,outline='')
    def label(self,x,y,text,sz=13,color=INK,bold=False,align='w'):
        return self.c.create_text(self.unit(x),self.unit(y),anchor=align,text=text,fill=color,
          font=('Microsoft YaHei UI',-max(9,self.unit(sz)),'bold' if bold else 'normal'))
    def draw(self):
        self.c.delete('all');self.zones=[]
        self.rect(12,11,382,58,18,'#ecdfd2')
        self.rect(13,12,380,56,17,'#fcf6ef')
        self.rect(22,21,38,38,13,'#f4dcc3')
        for x,y,r,col in [(41,40,12,'#ae4d2b'),(42,38,10,'#d87440'),(44,36,7,'#efa961'),(46,34,3,'#ffdfa4')]:
            self.c.create_oval(*map(self.unit,(x-r,y-r,x+r,y+r)),fill=col,outline='')
        self.label(70,31,'琥珀',18,INK,True)
        self.label(70,52,'AMBER   '+('5.0' if self.val['classic'] else '5.5.2'),10,MUTED,True)
        def button(x,y,w,h,text,active=False,primary=False):
            if len(self.zones)==self.focus:self.rect(x-2,y-2,w+4,h+4,13,'#d49364')
            self.rect(x,y,w,h,11,COPPER if primary else ('#ecd4be' if active else EDGE))
            if not primary:self.rect(x+1,y+1,w-2,h-2,10,'#f9e6d3' if active else PAPER)
            self.label(x+w/2,y+h/2,text,13,'#ffffff' if primary else (COPPER if active else INK),active or primary,'center')
            self.zones.append((x,y,x+w,y+h))
        if self.effects:
            self.label(24,96,'独立特效',17,INK,True)
            self.label(382,96,'5.0 下暂停' if self.val['classic'] else '随客户端状态显示',12,MUTED,False,'e')
            self.rect(21,125,364,220,18,EDGE);self.rect(22,126,362,218,17,PAPER)
            for i,(k,name,sub) in enumerate(EFFECTS):
                y=162+i*73
                if i:self.rect(38,y-37,328,1,0,'#f2ebe2')
                self.label(38,y-11,name,14,('#965809','#903364','#ac222a')[i],True)
                self.label(38,y+12,sub,12,MUTED)
                button(304,y-15,60,30,'已开' if self.val[k] else '已关',bool(self.val[k]))
            self.label(25,374,'三个开关只控制装饰，不会切换模型或更改权限。',12,INK)
            self.label(25,398,'完全访问警示可与任一档位同时显示。',12,MUTED)
            self.label(25,422,'实际权限请以输入框中的权限按钮为准。',12,MUTED)
            self.label(24,465,self.status,12,MUTED)
            button(22,501,105,40,'全部启用')
            button(135,501,103,40,'撤销调整')
            button(246,501,138,40,'保存设置',primary=True)
            button(258,24,126,33,'‹   外观调整')
            return
        if self.reading:
            self.label(24,96,'阅读与维护',17,INK,True)
            self.label(382,96,'5.0 不含阅读增强' if self.val['classic'] else '5.5.2',12,MUTED,False,'e')
            self.rect(21,125,364,317,18,EDGE);self.rect(22,126,362,315,17,PAPER)
            for i,(k,name,sub) in enumerate(FEATURES):
                y=152+i*52
                if i:self.rect(38,y-26,328,1,0,'#f2ebe2')
                self.label(38,y-9,name,13,COPPER if self.focus==i else INK,True)
                self.label(38,y+10,sub,11,MUTED)
                button(306,y-14,60,28,'已开' if self.val[k] else '已关',bool(self.val[k]))
            self.label(24,465,self.status,12,MUTED)
            button(22,501,105,40,'立即修复')
            button(135,501,103,40,'撤销调整')
            button(246,501,138,40,'保存设置',primary=True)
            button(258,24,126,33,'‹   外观调整')
            self.label(203,565,'完全退出玻璃版后，窗口检查自动停止',11,MUTED,False,'center')
            return
        for i,k in enumerate(PRESETS):
            selected=all(self.val[key]==v for key,v in preset(k).items())
            button(22+123*i,80,116,35,('✓  ' if selected else '')+k,selected)
        self.rect(21,132,364,300,18,EDGE);self.rect(22,133,362,298,17,PAPER)
        for i,(k,title,lo,hi,unit) in enumerate(FIELDS):
            y=157+i*50
            if i:self.rect(38,y-25,328,1,0,'#f2ebe2')
            self.label(38,y,title,13,COPPER if self.focus==i+3 else INK,self.focus==i+3)
            end=151+(self.val[k]-lo)*148/(hi-lo)
            self.rect(151,y-2,148,4,2,'#eee5db')
            if end>152:self.rect(151,y-2,end-151,4,2,'#bd6842')
            self.rect(end-8,y-8,16,16,8,COPPER);self.rect(end-6,y-6,12,12,6,PAPER)
            self.label(366,y,f'{self.val[k]}{unit}',12,COPPER,True,'e')
            self.zones.append((141,y-19,309,y+19))
        self.label(24,456,self.status,12,MUTED)
        self.label(24,477,'关闭时会撤回未保存的更改。' if self.online is False else '调节时实时预览，关闭会撤回未保存的更改。',12,MUTED)
        button(22,501,105,40,'恢复原版')
        button(135,501,103,40,'撤销调整')
        button(246,501,138,40,'保存设置',primary=True)
        button(268,24,114,33,'阅读与维护   ›')
        button(170,24,90,33,'独立特效')
        self.label(203,565,'Tab 切换控件    ·    方向键微调    ·    Esc 关闭',11,MUTED,False,'center')
    def zone(self,e):
        return next((i for i,(a,b,c,d) in enumerate(self.zones) if a<=e.x/self.s<=c and b<=e.y/self.s<=d),-1)
    def hover(self,e):self.c.config(cursor='hand2' if self.zone(e)>=0 else '')
    def hit(self,e):
        if self.exiting:return
        self.focus=self.zone(e)
        if not self.reading and not self.effects and 3<=self.focus<9:self.drag=self.focus-3;self.move(e)
        else:self.draw()
    def release(self,e):
        if self.exiting:return
        if self.drag is None and self.focus==self.zone(e):self.action(self.focus)
        self.drag=None
    def move(self,e):
        if self.drag is not None and not self.exiting:
            k,_,lo,hi,_=FIELDS[self.drag]
            self.val[k]=max(lo,min(hi,round(lo+(hi-lo)*(e.x/self.s-151)/148)))
            self.changed()
    def key(self,e):
        if self.exiting:return
        code=e.keysym
        if code=='Escape':self.quit()
        elif code=='Tab':
            self.focus=(self.focus+(-1 if e.state&1 else 1))%len(self.zones);self.draw()
            return 'break'
        elif code in ('Return','space'):self.action(self.focus)
        elif not self.reading and not self.effects and 3<=self.focus<9 and code in ('Left','Right','Up','Down','Home','End'):
            k,_,lo,hi,_=FIELDS[self.focus-3]
            v=self.val[k]+(1 if code in ('Right','Up') else -1)
            self.val[k]=lo if code=='Home' else hi if code=='End' else max(lo,min(hi,v))
            self.changed()
    def action(self,i):
        if i<0:return
        if self.effects:
            if i==6:self.effects=False;self.focus=-1;self.draw();return
            if i<3:
                key=EFFECTS[i][0];self.val[key]=1-self.val[key];self.changed();return
            if i==3:self.val.update({k:1 for k,*_ in EFFECTS});self.changed();return
            i+=6
        elif not self.reading and i==13:
            self.effects=True;self.focus=-1;self.draw();return
        elif (self.reading and i==9) or (not self.reading and i==12):
            self.reading=not self.reading;self.focus=-1;self.draw();return
        if self.reading:
            if i<6:
                key=FEATURES[i][0];self.val[key]=1-self.val[key];self.changed();return
            if i==6:
                self.status='正在检查并重新加载主题…';self.draw()
                self.push(mode='repair');self.request=self.seq;return
            i+=3
        if 0<=i<3:self.val.update(preset(list(PRESETS)[i]));self.changed()
        if i==10:self.val=self.orig.copy();self.changed()
        if i==11:
            try:save(self.path,self.val)
            except OSError as exc:messagebox.showerror('保存失败',str(exc));return
            self.orig=self.val.copy();self.push(mode='commit')
        if i==9:
            try:
                import theme
                theme.run('restore')
            except Exception as exc:messagebox.showerror('恢复失败',str(exc));return
            self.quit(True)
    def changed(self):
        self.draw()
        if self.pending is None:self.pending=self.root.after(45,self.push)
    def push(self,stop=False,remove=False,mode=None):
        if self.pending is not None:self.root.after_cancel(self.pending);self.pending=None
        self.seq+=1
        data={'remove':True} if remove else self.val.copy()
        if mode:data[mode]=True
        self.link.jobs.put((self.seq,data,stop))
    def check(self):
        while not self.link.result.empty():
            n,ok=self.link.result.get()
            if n!=self.seq:continue
            if self.exiting:
                if self.restore:messagebox.showinfo('琥珀','已恢复安装前配色。请完全退出 Codex，再从原图标打开以关闭本次本地调试。')
                self.root.destroy();return
            self.online=ok
            self.status=('已连接  ·  ' if ok else '未连接  ·  ')+('设置已保存' if self.val==self.orig and self.path.exists() else '使用默认值' if self.val==self.orig else '更改尚未保存')
            if not ok:self.status='离线  ·  保存后下次从「琥珀玻璃」启动时生效' if self.val!=self.orig else '离线  ·  从「琥珀玻璃」启动后重新打开面板'
            if n==self.request:self.status='主题已重新加载' if ok else '请先从「琥珀玻璃」启动，再点立即修复'
            self.draw()
        self.root.after(55,self.check)
    def quit(self,restore=False):
        if self.exiting:return
        self.exiting=True;self.restore=restore;self.val=self.orig.copy()
        self.status='正在恢复…' if restore else '正在关闭…';self.draw()
        self.push(True,restore)
        if not restore:self.root.withdraw()
        self.root.after(22000,self.root.destroy)

if __name__=='__main__':
    api=ctypes.windll.user32
    try:api.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
    except Exception:api.SetProcessDPIAware()
    mutex=ctypes.windll.kernel32.CreateMutexW(None,False,'Local\\CodexAmber5Panel')
    if ctypes.windll.kernel32.GetLastError()==183:
        hwnd=api.FindWindowW(None,'琥珀  ·  主题控制中心')
        if hwnd:api.ShowWindow(hwnd,9);api.SetForegroundWindow(hwnd)
    else:
        root=tk.Tk();Panel(root,Link());root.mainloop()
