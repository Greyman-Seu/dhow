"""Python observation programs. Linux worker, isolated interpreter, JSON I/O."""
import ast, json, os, subprocess, sys
from pathlib import Path

SPEC = """Write a Python function def build(s): that prepares evidence for a robot solver.
Generate it for THIS task from the instruction and sensor inventory. No predetermined stages.
s is a dict: task (str), world_mm (XYZ list), tool_to_world_xyzw (list), width_mm (float),
history (up to 3 previous observations, oldest first; each has world_mm, width_mm, answers),
answers (current short answers, each has fact and optional uv and point_tool_mm),
available (image names front,wrist and, if history exists, prev_front,prev_wrist),
feedback (missing evidence string), depth (bool). No raw pixels in s.
Return a dict: images (nonempty list chosen from available), facts (dict of derived observations),
ask (one short question or None when ready for a decision). Example shape only:
{"images":["front"],"facts":{},"ask":None}
The harness calls build again after every short answer. Ask 0-3 questions, then ask=None.
You may ask for pixel coordinates on current front to measure depth, if available.
Select informative views, compute changes, branch on evidence and previous answers.
Never supply actions, solutions, coordinates of goals, scripts for a time sequence or task IDs.
Plain Python only. Local assignments, if/else, return, subscripts, comparisons, bools,
lists, dicts, arithmetic + - * /, len, abs, min, max, round only. No imports,
methods, loops, annotations, decorators or markdown. Use short Chinese questions."""

def run(code,s):
    child=subprocess.run([sys.executable,'-I','-S',str(Path(__file__).resolve())],
        input=json.dumps([code,s],allow_nan=False),text=True,capture_output=True,
        timeout=2,env={'LC_ALL':'C.UTF-8'},cwd='/')
    if child.returncode:
        raise ValueError('build rejected: '+child.stderr[-240:])
    out=json.loads(child.stdout)
    if type(out)!=dict or set(out)!={'images','facts','ask'}:
        raise ValueError('return images, facts, ask')
    names=out['images']
    if type(names)!=list or not 1<=len(names)<=4 or not all(v in s['available'] for v in names) or len(names)!=len(set(names)):
        raise ValueError('bad views')
    if type(out['facts'])!=dict or (out['ask'] is not None and
        (type(out['ask'])!=str or not 0<len(out['ask'])<=220)):
        raise ValueError('bad evidence')
    return out

def worker():
    import resource
    for key,n in [(resource.RLIMIT_CPU,1),(resource.RLIMIT_AS,96<<20),(resource.RLIMIT_CORE,0)]:
        resource.setrlimit(key,(n,n))
    code,s=json.load(sys.stdin)
    if len(code)>5000: raise ValueError('program too long')
    tree=ast.parse(code)
    fn,=tree.body
    if not isinstance(fn,ast.FunctionDef) or fn.name!='build' or fn.decorator_list or ast.unparse(fn.args)!='s' or fn.returns or fn.type_params:
        raise ValueError('expected def build(s)')
    allowed=(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Return,ast.Assign,
        ast.If,ast.IfExp,ast.Compare,ast.Eq,ast.NotEq,ast.Is,ast.IsNot,ast.In,ast.NotIn,
        ast.Lt,ast.Gt,ast.LtE,ast.GtE,ast.BoolOp,ast.And,ast.Or,ast.UnaryOp,ast.USub,
        ast.Not,ast.BinOp,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.Subscript,ast.Slice,
        ast.Load,ast.Store,ast.Constant,ast.Name,ast.List,ast.Dict,ast.Tuple,ast.Call)
    funcs=dict(len=len,abs=abs,min=min,max=max,round=round)
    for node in ast.walk(tree):
        if type(node) not in allowed or (isinstance(node,ast.FunctionDef) and node is not fn):
            raise ValueError(type(node).__name__)
        if isinstance(node,ast.Assign) and not all(type(t)==ast.Name and t.id not in funcs for t in node.targets):
            raise ValueError('local variables only')
        if isinstance(node,ast.Call) and (type(node.func)!=ast.Name or node.func.id not in funcs):
            raise ValueError('forbidden call')
        if isinstance(node,ast.Name) and node.id.startswith('_'):
            raise ValueError('private name')
    scope={'__builtins__':{},**funcs}
    exec(compile(tree,'<context>','exec'),scope)
    data=json.dumps(scope['build'](s),allow_nan=False)
    if len(data)>6000: raise ValueError('context too large')
    print(data)

if __name__=='__main__': worker()
