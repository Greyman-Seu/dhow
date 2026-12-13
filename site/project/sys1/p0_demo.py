"""Offline example only. No code or labels in this file enter dynamic mode."""
from scipy.spatial.transform import Rotation as R
from p0 import snapshot, solve, remember, rnd, jpeg, TASK

V1="""def build(s):
    q = None
    if not s['answers']:
        q = '指令中的黑碗是哪只？夹爪与它的相对位置如何？'
    return {'images':['front'], 'facts':{}, 'ask':q}"""

V2="""def build(s):
    views = ['front','wrist']
    facts = {}
    if s['history']:
        last = s['history'][-1]
        dz = round(s['world_mm'][2] - last['world_mm'][2], 1)
        dw = round(s['width_mm'] - last['width_mm'], 1)
        facts = {'dz_mm':dz, 'dwidth_mm':dw}
        if abs(dw) > 3 or s['width_mm'] < 30:
            views = views + ['prev_front']
    q = None
    if not s['answers']:
        q = '结合腕图，描述目标碗、夹爪和盘子的相对位置。'
    elif len(s['answers']) == 1 and 'prev_front' in views:
        q = '结合前后帧和读数，能否确认碗随夹爪移动？'
    return {'images':views, 'facts':facts, 'ask':q}"""

# Illustrative short answers, keyed by observed frame. No action or phase labels.
notes={
0:'桌面中央那只，夹爪还在它上方较远处。',
4:'目标在桌面中央，另一只靠近盘子。夹爪仍高于目标。',
8:'选中央的碗，夹爪在碗口上方，尚有间距。',
12:'目标仍在中央，夹爪接近碗口上方。',
16:'中央黑碗的边缘靠近夹爪投影，正面难判断深度。',
20:'腕图能看到中央碗的碗沿，夹爪仍张开，盘子在旁边。',
24:'夹爪靠近目标碗的边缘，碗仍在桌上。',
28:'碗沿接近两指之间，目标尚未移向盘子。',
32:'两指分处碗沿附近，碗仍有桌面支撑。',
34:'夹爪张开，已靠近碗沿，盘子与碗仍分开。',
39:'指间距减小，碗沿在两指附近。',44:'夹爪靠拢在碗沿，碗底仍接近桌面。',
49:'夹爪抬高，目标碗与盘子仍有横向偏差。',
54:'碗离开桌面，盘子在侧下方。',58:'碗随夹爪上移，碗底高于盘面。',
62:'目标碗在空中，正靠近盘子。',66:'夹爪与碗一起靠近盘子上方。',
70:'碗的投影与盘面部分重叠。',74:'碗在盘子上方，夹爪仍靠拢。',
78:'碗底靠近盘面，碗沿仍在两指附近。',82:'碗位于盘面范围内，高度差减小。',
86:'夹爪与碗都靠近盘面。',90:'碗底接近盘面，仍无法确认是否完全松手。',
94:'碗已接近放稳，夹爪仍较窄。',98:'碗在盘中，手指开始分开。',
102:'碗在盘中，指间距继续增大。'}

def offline(d,log):
    e=d['obs/ee_states'][:]
    cuts=sorted(notes)
    hist=[]
    version=1
    for k,i in enumerate(cuts):
        j=cuts[min(k+1,len(cuts)-1)]
        r=R.from_rotvec(e[i,3:])
        images=['front','wrist']+(['prev_front','prev_wrist'] if hist else [])
        s=snapshot(TASK,e[i,:3],r,d['obs/gripper_states'][i],hist,images,False)
        events=[]
        def ask(x):
            if x['ask'] is None:
                if j==i: return {'done':True}
                g=d['actions'][i+1:j+1,-1]
                assert (g==g[0]).all()
                return dict(mm=rnd(r.inv().apply(e[j,:3]-e[i,:3])*1000),
                    mrad=rnd((r.inv()*R.from_rotvec(e[j,3:])).as_rotvec()*1000),
                    grip=int(g[0]),ticks=j-i)
            if i==20 and 'wrist' not in x['images']:
                return {'need':'正面看不清两指与碗沿的间距，请补腕图，并在夹爪收紧时比较前后帧。'}
            if not x['answers']: return {'fact':notes[i]}
            return {'fact':('手指在张开，碗仍在盘中，不能确认跟随。' if i>=98 else
                '夹爪与碗一起移动，碗沿和手指的相对位置变化小。' if 49<=i<=86 else
                '仅凭指间距和当前两帧，还不能确认稳定跟随。')}
        def record(row):
            events.append(dict(version=version,**row))
        initial=s.copy()
        initial['answers']=[]
        y=solve(V1 if version==1 else V2,s,ask,lambda uv:None,record)
        if 'need' in y:
            version=2
            s.update(feedback=y['need'],answers=[])
            solve(V2,s,ask,lambda uv:None,record)
        hist.append(remember(s))
        log(dict(frame=i,end=j,snapshot=initial,events=events,
            front=jpeg(d['obs/agentview_rgb'][i][::-1]),
            wrist=jpeg(d['obs/eye_in_hand_rgb'][i][::-1])))
