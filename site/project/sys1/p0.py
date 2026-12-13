"""Dhow S1 P0. Python 3.12. Simulation only. See p0.html for setup."""
import argparse, base64, hashlib, io, json, os, time
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation as R

NAME = "pick_up_the_black_bowl_from_table_center_and_place_it_on_the_plate"
TASK = "Pick the akita black bowl from table center and place it on the plate"
SHA = "75ede0cf5fbfc925093671b55032ad80f1b1f1cf35442ec6c663460d37d3e0b3"
# Reviewed example of the Sys2 DSL. Each line is a conditional observation rule.
PLAN = """find front 桌面中央的黑碗在哪里？与盘边那只有何区别？
align wrist 夹爪与目标碗沿的接触点是否对齐？
grip wrist 碗沿在两指之间吗？夹爪闭合到什么程度？
lift pair 试提前后碗与夹爪是否一起移动？
carry front 盘子中心在哪里？碗是否仍被夹住？
lower wrist 碗底与盘面的间隙是否允许松爪？
check pair 是否可松爪？松爪后目标碗是否独立留在盘上？"""
STAGES = [line.split()[0] for line in PLAN.splitlines()]
def compile_plan(code):
    # No eval/exec. Only the named views and bounded questions are legal.
    rows = [l.split(maxsplit=2) for l in code.strip().splitlines()]
    if [x[0] for x in rows] != STAGES:
        raise ValueError("stage mismatch")
    out = {}
    for k,v,q in rows:
        if v not in ('front','wrist','pair') or len(q)>96 or any(c.isdigit() for c in q):
            raise ValueError("invalid context rule")
        out[k] = (v,q)
    return out

def rnd(x):
    return np.asarray(x).round(4).tolist()

def jpeg(im):
    b=io.BytesIO()
    Image.fromarray(im).save(b,format='JPEG',quality=85)
    return base64.b64encode(b.getvalue()).decode()

def context(plan,stage,frame,p,rot,g,history):
    view,q=plan[stage]
    return dict(task=TASK,stage=stage,frame=frame,view=view,question=q,
                world_mm=rnd(p*1000),tool_to_world_xyzw=rnd(rot.as_quat()),
                width_mm=round(float(g[0]-g[1])*1000,2),history=history[-2:])

def offline(d,log):
    # These are hand-annotated boundaries for demo_0 ONLY. Never used by live().
    edges=[0,4,8,12,16,20,24,28,32,34,39,44,49,54,58,62,66,70,74,78,82,86,90,94,98,102]
    e=d['obs/ee_states'][:]
    history=[]
    for i,j in zip(edges,edges[1:]):
        k=next(k for k,end in zip(STAGES,[20,34,44,54,78,98,103]) if i<end)
        r=R.from_rotvec(e[i,3:])
        c=context(compile_plan(PLAN),k,i,e[i,:3],r,d['obs/gripper_states'][i],history)
        # Only the scorer reads the future. Reached pose != original commanded pose.
        y=dict(mm=rnd(r.inv().apply(e[j,:3]-e[i,:3])*1000),
               mrad=rnd((r.inv()*R.from_rotvec(e[j,3:])).as_rotvec()*1000),
               grip=int(d['actions'][i+1,-1]),ticks=j-i)
        assert np.all(d['actions'][i+1:j+1,-1]==y['grip'])
        assert np.linalg.norm(e[i,:3]+r.apply(np.array(y['mm'])/1000)-e[j,:3])<1e-6
        log(dict(input=c,reference=y,end=j,front=jpeg(d['obs/agentview_rgb'][i][::-1]),
                 wrist=jpeg(d['obs/eye_in_hand_rgb'][i][::-1])))
        history.append(dict(frame=i,width=c['width_mm'],stage=k,mm=c['world_mm']))
    log(dict(final=102,front=jpeg(d['obs/agentview_rgb'][102][::-1]),
             wrist=jpeg(d['obs/eye_in_hand_rgb'][102][::-1])))

def call(role,prompt,images,deadline):
    import requests
    url=os.environ[role+'_URL'].rstrip('/')+'/chat/completions'
    content=[dict(type='text',text=prompt)]
    for b in images:
        content.append(dict(type='image_url',image_url=dict(url='data:image/jpeg;base64,'+b)))
    timeout=deadline-time.monotonic()
    if timeout<=0: raise TimeoutError
    res=requests.post(url,headers={'Authorization':'Bearer '+os.getenv(role+'_KEY','local')},
        json=dict(model=os.environ[role+'_MODEL'],temperature=0,max_tokens=600,
                  messages=[dict(role='user',content=content)]),timeout=timeout)
    res.raise_for_status()
    if time.monotonic()>deadline: raise TimeoutError
    return res.json()['choices'][0]['message']['content'].strip()

def generate(reason,deadline):
    prompt=(TASK+'\nWrite an observation program. Return seven plain lines only. Each line: '
       'stage view short_question. Stages in order: '+' '.join(STAGES)+
       '. View: front (external), wrist (external plus wrist), pair (previous and current external plus wrist). '
       'One short Chinese visual question per stage. No answers, commands, numbers or markdown. '
       'If feedback is given change the relevant question or view. Feedback: '+reason)
    code=call('S2',prompt,[],deadline)
    return code,compile_plan(code)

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
    if type(n)!=int or not 2<=n<=10 or y['grip'] not in (-1,1) or y['next'] not in STAGES:
        raise ValueError('action contract')
    for left in range(n,0,-1):
        cur,ori=pose(o)
        delta=np.r_[(goal-cur)/.05,(target*ori.inv()).as_rotvec()/.5]
        a=np.r_[np.clip(delta/min(left,2),-1,1),y['grip']]
        o,_,_,_=env.step(a)
    return o

def live(env,o,args,log):
    deadline=time.monotonic()+args.seconds
    stage='find'
    code,plan=(generate('initial',deadline) if args.mode=='dynamic' else (PLAN,compile_plan(PLAN)))
    if args.mode=='fixed':
        plan={k:('pair','核对目标、夹持和放置状态，指出当前相关的可见点。') for k in STAGES}
        code='fixed'
    log(dict(program=code))
    hist=[]
    prev=None
    frame=updates=0
    for turn in range(args.rounds):
        p,r=pose(o)
        c=context(plan,stage,frame,p,r,o['robot0_gripper_qpos'],hist)
        front=jpeg(o['agentview_image'][::-1])
        images=[front]
        names=['front']
        if c['view']=='pair' and prev:
            images.append(prev)
            names.append('previous_front')
        if c['view']!='front':
            images.append(jpeg(o['robot0_eye_in_hand_image'][::-1]))
            names.append('wrist')
        c['images']=names
        start=time.monotonic()
        raw=call('S1',json.dumps(c,ensure_ascii=False)+
            '\nAnswer the question. Pick ONE visible relevant surface point on the CURRENT FIRST image. '
            'Top left is [0,0], bottom right [127,127]. Only JSON {"fact":"short","uv":[u,v]}. '
            'If insufficient use {"need":"specific missing evidence"}.',images,deadline)
        clue=json.loads(raw)
        log(dict(turn=turn,input=c,jpeg=images,aux=clue))
        if 'need' not in clue:
            c['aux']=clue
            c['point_tool_mm']=measure(env.sim,o,clue['uv'],r,p)
            raw=call('S1',json.dumps(c,ensure_ascii=False)+
                '\nA point is a surface measurement, not a grasp target. null = unreliable depth. '
                'Panda parallel jaws. world +Z up, tool_to_world quaternion xyzw. '
                'Return only JSON {"mm":[x,y,z],"mrad":[rx,ry,rz],"grip":-1,"ticks":4,"next":"align"}. '
                'Relative to CURRENT tool, rotation vector, norms <=90 mm and <=400 mrad. '
                'Grip -1 open or +1 close for whole segment, 2..10 ticks at 20 Hz. Choose next observation stage '
                +str(STAGES)+'. If missing evidence return {"need":"what"}. Only after release and visual verification '
                'return {"done":true}.',images,deadline)
            y=json.loads(raw)
        else:
            y=clue
        log(dict(turn=turn,reply_time_s=time.monotonic()-(deadline-args.seconds),decision=y,point_tool_mm=c.get('point_tool_mm'),
                 elapsed_ms=round((time.monotonic()-start)*1000)))
        if 'need' in y:
            if updates>=2: return 'insufficient'
            updates+=1
            reason=stage+' '+str(y['need'])[:150]
            if args.mode=='dynamic':
                code,plan=generate(reason+'\nPrevious program:\n'+code,deadline)
            elif args.mode=='reviewed':
                plan[stage]=('pair',plan[stage][1])
            log(dict(feedback=reason,program=code,view=plan[stage][0]))
            hist.append(dict(frame=frame,missing=reason))
            # No new physical observation is implied by re-reading the same frame.
            continue
        if y.get('done') is True:
            return 'reported_done'
        prev=front
        hist.append(dict(frame=frame,width=c['width_mm'],stage=stage,mm=c['world_mm'],command=y))
        o=track(env,o,y)
        frame+=y['ticks']
        stage=y['next']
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
    a=ap.parse_args()
    with open(a.out,'x',encoding='utf8') as out:
        def log(row):
            print(json.dumps(row,ensure_ascii=False,allow_nan=False),file=out,flush=True)
        log(dict(mode=a.mode,seed=a.seed,task=TASK,models=[os.getenv(s+'_MODEL') for s in ('S1','S2')]))
        if a.mode in ('offline','replay'):
            import h5py
            with open(a.file,'rb') as src:
                if hashlib.file_digest(src,'sha256').hexdigest()!=SHA: raise ValueError('dataset hash mismatch')
            data=h5py.File(a.file,'r')['data/demo_0']
            if a.mode=='offline':
                offline(data,log)
                return
        from libero.libero import get_libero_path
        from libero.libero.envs import OffScreenRenderEnv
        bddl=Path(get_libero_path('bddl_files'))/'libero_spatial'/(NAME+'.bddl')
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
                stop=live(env,o,a,log)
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
