"""Dhow S1 P0. Python 3.12. Simulation only. See p0.html for setup."""
import argparse, base64, hashlib, io, json, os, time
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as R

NAME = "pick_up_the_black_bowl_from_table_center_and_place_it_on_the_plate"
TASK = "Pick the akita black bowl from table center and place it on the plate"
SHA = "75ede0cf5fbfc925093671b55032ad80f1b1f1cf35442ec6c663460d37d3e0b3"
import re, subprocess
from p0_runtime import run

def rnd(x):
    return np.asarray(x).round(4).tolist()

def jpeg(im):
    b=io.BytesIO()
    Image.fromarray(im).save(b,format='JPEG',quality=85)
    return base64.b64encode(b.getvalue()).decode()

def call(role,prompt,images,deadline):
    import requests
    url=os.environ[role+'_URL'].rstrip('/')+'/chat/completions'
    content=[dict(type='text',text=prompt)]
    for b in images:
        content.append(dict(type='image_url',image_url=dict(url='data:image/jpeg;base64,'+b)))
    timeout=deadline-time.monotonic()
    if timeout<=0: raise TimeoutError
    res=requests.post(url,headers={'Authorization':'Bearer '+os.getenv(role+'_KEY','local')},
        json=dict(model=os.environ[role+'_MODEL'],temperature=0,max_tokens=1700 if role=='S2' else 600,
                  messages=[dict(role='user',content=content)]),timeout=timeout)
    res.raise_for_status()
    if time.monotonic()>deadline: raise TimeoutError
    return res.json()['choices'][0]['message']['content'].strip()

def measure(sim,obs,uv,rot,pos):
    from robosuite.utils import camera_utils as cam
    if not isinstance(uv,list) or len(uv)!=2 or not all(type(v)==int and 0<=v<=127 for v in uv):
        raise ValueError('pixel outside frame')
    u,v=uv
    z=cam.get_real_depth_map(sim,obs['agentview_depth'][::-1].squeeze())
    window=z[max(v-1,0):v+2,max(u-1,0):u+2]
    if not np.isfinite(window).all() or np.ptp(window)>.025:
        return None
    K=cam.get_camera_intrinsic_matrix(sim,'agentview',128,128)
    T=cam.get_camera_extrinsic_matrix(sim,'agentview')
    pt=T[:3,:3]@(np.linalg.solve(K,[u,v,1])*float(np.median(window)))+T[:3,3]
    return rnd(rot.inv().apply(pt-pos)*1000)

def pose(o):
    return o['robot0_eef_pos'],R.from_quat(o['robot0_eef_quat'])

def track(env,o,y):
    p,r=pose(o)
    def vector(name,limit):
        a=np.asarray(y[name],dtype=float)
        if a.shape!=(3,) or not np.isfinite(a).all() or np.linalg.norm(a)>limit:
            raise ValueError(name)
        return a/1000
    goal=p+r.apply(vector('mm',90))
    target=r*R.from_rotvec(vector('mrad',400))
    n=y['ticks']
    if type(n)!=int or not 2<=n<=10 or y['grip'] not in (-1,1):
        raise ValueError('action contract')
    for left in range(n,0,-1):
        cur,ori=pose(o)
        delta=np.r_[(goal-cur)/.05,(target*ori.inv()).as_rotvec()/.5]
        a=np.r_[np.clip(delta/min(left,2),-1,1),y['grip']]
        o,_,_,_=env.step(a)
    return o

def generate(s,old,deadline,log):
    from p0_runtime import SPEC
    prompt=SPEC+'\nInput snapshot: '+json.dumps(s,ensure_ascii=False)
    if old: prompt+='\nRevise for missing evidence. Previous source:\n'+old
    for attempt in range(2):
        code=call('S2',prompt,[],deadline).strip()
        if code.startswith('```'):
            code='\n'.join(code.splitlines()[1:-1])
        try:
            run(code,s)
        except (ValueError,subprocess.TimeoutExpired) as err:
            log(dict(rejected=code,reason=str(err)))
            prompt+='\nFix invalid Python:\n'+code+'\n'+str(err)
            continue
        log(dict(sys2_input=prompt,program=code))
        return code
    raise ValueError('invalid Sys2 program')

FIXED="""def build(s):
    q = None if s['answers'] else '概述目标和相关物体的可见状态。'
    return {'images':s['available'], 'facts':{}, 'ask':q}"""

AUX=('Return JSON {"fact":"short observation"} or {"fact":"short","uv":[u,v]} for an observable surface '
     'in the current front image only. Pixels [0,0] top left to [127,127]. If missing necessary evidence '
     'return {"need":"specific missing information"}.')
DECIDE=('Solve only the next target for the task, given the evidence. Panda parallel jaws, +Z up in world. '
        'Return JSON {"mm":[x,y,z],"mrad":[rx,ry,rz],"grip":-1,"ticks":4}. Translation and rotation vector '
        'relative to the current TOOL, norms <=90 mm and <=400 mrad. -1 open or +1 close, 2..10 ticks at 20 Hz. '
        'Surface measurements are not targets. Use {"need":"missing information"} if underdetermined or '
        '{"done":true} if the observed task goal is already satisfied. No markdown.')

def snapshot(task,p,r,g,history,images,depth):
    return dict(task=task,world_mm=rnd(p*1000),tool_to_world_xyzw=rnd(r.as_quat()),
        width_mm=round(float(g[0]-g[1])*1000,2),history=history[-3:],available=list(images),
        answers=[],feedback='',depth=depth)

def solve(code,s,ask,depth_fn,record):
    # Only the selected evidence, current proprioception and answers enter S1.
    for _ in range(4):
        ctx=run(code,s)
        if ctx['ask'] and len(s['answers'])>=3: raise ValueError('question budget')
        x={k:s[k] for k in ['task','world_mm','tool_to_world_xyzw','width_mm','depth']}
        x.update(ctx,answers=s['answers'].copy())
        y=ask(x)
        if type(y)!=dict: raise ValueError('JSON object expected')
        record(dict(input=x,output=y))
        if set(y)=={'need'} and type(y['need'])==str and y['need'].strip():
            return y
        if ctx['ask'] is None:
            if y.get('done') is True and set(y)=={'done'}: return y
            if set(y)!={'mm','mrad','grip','ticks'}: raise ValueError('pose schema')
            return y
        if not set(y)<= {'fact','uv'} or type(y.get('fact'))!=str or len(y['fact'])>300:
            raise ValueError('auxiliary schema')
        answer=y.copy()
        if 'uv' in y:
            if 'front' not in x['images']: raise ValueError('no front image')
            answer['point_tool_mm']=depth_fn(y['uv'])
        s['answers'].append(answer)

def remember(s):
    return {k:s[k] for k in ('width_mm','world_mm','answers')}

def live(env,o,args,task,log):
    start=time.monotonic()
    deadline=start+args.seconds
    code=FIXED if args.mode=='fixed' else ''
    if args.mode=='reviewed':
        code=Path(args.program).read_text()
    hist,prev=[],{}
    frame=updates=version=0
    if code: log(dict(program=code))
    for turn in range(args.rounds):
        p,r=pose(o)
        images={'front':jpeg(o['agentview_image'][::-1]),'wrist':jpeg(o['robot0_eye_in_hand_image'][::-1]),**prev}
        s=snapshot(task,p,r,o['robot0_gripper_qpos'],hist,images,True)
        log(dict(turn=turn,frame=frame,snapshot=s,jpeg=images))
        def ask(x):
            text=json.dumps(x,ensure_ascii=False)+'\n'+(AUX if x['ask'] else DECIDE)
            raw=call('S1',text,[images[n] for n in x['images']],deadline)
            try: return json.loads(raw)
            except ValueError:
                log(dict(invalid_reply=raw))
                raise
        while True:
            if not code or s['feedback']:
                code=generate(s,code,deadline,log)
                version+=1
            y=solve(code,s,ask,lambda uv:measure(env.sim,o,uv,r,p),
                    lambda row:log(dict(turn=turn,version=version,reply_time_s=time.monotonic()-start,**row)))
            if 'need' not in y: break
            if args.mode!='dynamic' or updates>=2: return 'insufficient'
            updates+=1
            s['feedback']=y['need'][:200]
            s['answers']=[]
        if time.monotonic()>deadline: return 'timeout'
        if y.get('done') is True: return 'reported_done'
        o=track(env,o,y)
        hist.append(remember(s))
        prev={'prev_front':images['front'],'prev_wrist':images['wrist']}
        frame+=y['ticks']
        log(dict(turn=turn,frame=frame,executed=y,world_mm=rnd(pose(o)[0]*1000)))
        if time.monotonic()>deadline: return 'timeout'
    return 'round_limit'

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('mode',choices=['offline','replay','reviewed','dynamic','fixed'])
    ap.add_argument('--file',default='bowl.hdf5')
    ap.add_argument('--seed',type=int,default=0)
    ap.add_argument('--seconds',type=int,default=90)
    ap.add_argument('--rounds',type=int,default=60)
    ap.add_argument('--out',default='run.jsonl')
    ap.add_argument('--program',help='Python file for reviewed baseline')
    ap.add_argument('--task',default='libero_spatial/'+NAME,help='suite/stem for any installed LIBERO task')
    a=ap.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9_-]+/[A-Za-z0-9_-]+',a.task): ap.error('suite/stem required')
    if a.mode in ('offline','replay') and a.task!='libero_spatial/'+NAME: ap.error('demo file is bowl-specific')
    if a.mode=='reviewed' and not a.program: ap.error('provide --program')
    with open(a.out,'x',encoding='utf8') as out:
        def log(row):
            print(json.dumps(row,ensure_ascii=False,allow_nan=False),file=out,flush=True)
        log(dict(mode=a.mode,seed=a.seed,task_id=a.task,models=[os.getenv(s+'_MODEL') for s in ('S1','S2')]))
        if a.mode in ('offline','replay'):
            import h5py
            with open(a.file,'rb') as src:
                if hashlib.file_digest(src,'sha256').hexdigest()!=SHA: raise ValueError('dataset hash mismatch')
            data=h5py.File(a.file,'r')['data/demo_0']
            if a.mode=='offline':
                from p0_demo import offline
                offline(data,log)
                return
        from libero.libero import get_libero_path
        from libero.libero.envs import OffScreenRenderEnv
        bddl=Path(get_libero_path('bddl_files'))/(a.task+'.bddl')
        task=re.search(r'\(:language\s+([^)]*)\)',bddl.read_text()).group(1).strip()
        log(dict(instruction=task))
        np.random.seed(a.seed)
        import random
        random.seed(a.seed)
        env=OffScreenRenderEnv(bddl_file_name=str(bddl),camera_depths=True,control_freq=20)
        try:
            env.seed(a.seed)
            o=env.reset()
            if a.mode=='replay':
                o=env.set_init_state(data['states'][0])
                for i,action in enumerate(data['actions']):
                    o,_,done,_=env.step(action)
                    log(dict(step=i,goal=bool(done),world_mm=rnd(o['robot0_eef_pos']*1000)))
                stop='demo_end'
            else:
                log(dict(initial_sha256=hashlib.sha256(env.get_sim_state().tobytes()).hexdigest()))
                stop=live(env,o,a,task,log)
            result=dict(stop=stop,goal=bool(env.check_success()))
            if a.mode!='replay': result['success']=stop=='reported_done' and result['goal']
            print(result)
            log(result)
        except Exception as exc:
            log(dict(stop='error',error=type(exc).__name__,success=False))
            raise
        finally:
            env.close()
if __name__=='__main__':
    main()
