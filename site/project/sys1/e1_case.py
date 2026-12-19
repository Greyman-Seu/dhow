#!/usr/bin/env python3
"""Dhow S1 / E1. Rebuild prompt snapshots from the published P0 bowl fixture.
Python 3.10+, standard library. No model, robot, network or simulator.
Use: python3 e1_case.py p0-data.js --out e1-out
This is a test fixture, NOT an independent training or test split.
P0 data attribution and changes: https://dhow.top/project/sys1/p0.html#sources
"""
from __future__ import annotations
import argparse
import base64
from collections import Counter
from copy import deepcopy
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path

SHA = "a67c3461833bf8adecb4ec2c377b27acd80c7084b8d15f0954aca2f8d0aba948"
PROTOCOL = """[ROLE]
你是单臂机器人的局部决策器。只依据已给的测量和图像回答当前问题。一次只输出一个 JSON 对象。
[ENVIRONMENT]
Panda 单臂，两指夹爪。世界系 W 右手、+Z 向上。T 的原点为夹爪参考点，轴取当前 EEF 朝向。
world_mm 是 T 原点在 W 中的位置。tool_to_world_xyzw 是从 T 转到 W 的四元数。width_mm 为当前两个手指关节的间距读数。
front 为外部视角，wrist 随手腕运动。RGB 128×128，左上角 (0,0)，u 向右、v 向下。无深度，未给相机外参。不能把图像向右等同于工具 +X。
[OBSERVATION]
history 为最旧到最新的已结束短段，含两端的实测状态。answers 只含本次观测已有的短答，不是独立测量。图片按 images 顺序附上，@ 后为观测帧号。历史指代以任务开始时的对象为准。
[ACTION]
动作对象字段为 mm、mrad、grip、ticks。mm 为当前 T 下的三维相对平移，mrad 为当前 T 下的三维相对旋转向量。范数上限分别为 90 和 400。grip 为 -1 张开或 1 闭合，ticks 为 2 到 10 的整数，20 Hz。一次只发下一小段。执行结果以下一帧实测为准。
[RESPONSE]
ask 非空时回答 {"fact":"短答"}。普通问题只报告可见事实。若 ask 以 [意图] 开头，回答也以 [意图] 开头，说明拟采取的选择，不能当作事实。ask 为 null 时返回动作对象，或在已有证据确认放好并松手后返回 {"done":true}。确实缺少必要条件时，两种模式均可返回 {"need":"缺少哪项证据"}。不输出 Markdown。"""

def normalize_numbers(x):
    """Use the same notation as the browser for integral floats in this fixture."""
    if type(x) is float and x.is_integer():
        return int(x)
    if isinstance(x, list):
        return [normalize_numbers(v) for v in x]
    if isinstance(x, dict):
        return {k: normalize_numbers(v) for k, v in x.items()}
    return x

def dumps(x):
    return json.dumps(normalize_numbers(x), ensure_ascii=False, allow_nan=False, separators=(",", ":"))

def load_fixture(path):
    raw = Path(path).read_bytes()
    if sha256(raw).hexdigest() != SHA:
        raise ValueError("Expected the published P0 fixture, downloaded without text conversion")
    # Never evaluate JS. The file has one JSON array assigned to const frames.
    return json.loads(raw.decode().split("const frames=", 1)[1].strip().removesuffix(";"))

def state(row):
    s = row["snapshot"]
    return dict(frame=row["frame"], world_mm=s["world_mm"],
                tool_to_world_xyzw=s["tool_to_world_xyzw"], width_mm=s["width_mm"])

def validate(y, ask):
    if type(y) is not dict:
        raise ValueError("not a JSON object")
    if set(y) == {"need"} or (ask is not None and set(y) == {"fact"}):
        value = next(iter(y.values()))
        if not isinstance(value, str) or not 0 < len(value.strip()) <= 300:
            raise ValueError("empty/long short answer")
        return next(iter(y))
    if ask is not None:
        raise ValueError("action while answering a question")
    if set(y) == {"done"} and y["done"] is True:
        return "done"
    if set(y) != {"mm", "mrad", "grip", "ticks"}:
        raise ValueError("wrong fields")
    for k, limit in [("mm", 90), ("mrad", 400)]:
        v = y[k]
        if (type(v) is not list or len(v) != 3 or
            not all(type(x) in (int, float) and isfinite(x) and abs(x) <= limit for x in v)
            or sum(x*x for x in v) > limit**2):
            raise ValueError(k)
    if type(y["grip"]) is not int or y["grip"] not in (-1, 1):
        raise ValueError("grip")
    if type(y["ticks"]) is not int or not 2 <= y["ticks"] <= 10:
        raise ValueError("ticks")
    return "act"

QUESTIONS = {None, "指令中的黑碗是哪只？夹爪与它的相对位置如何？",
             "结合腕图，描述目标碗、夹爪和盘子的相对位置。",
             "结合前后帧和读数，能否确认碗随夹爪移动？"}

def checked_context(past, plan, prior):
    # These are invariants of this fixture only; never trust arbitrary program text.
    ctx = plan["input"]
    if ctx["ask"] not in QUESTIONS:
        raise ValueError("unreviewed question")
    if plan["version"] == 2:
        start, end = map(state, past[-2:])
        expected = dict(dz_mm=round(end["world_mm"][2]-start["world_mm"][2],1),
                        dwidth_mm=round(end["width_mm"]-start["width_mm"],1))
    else:
        expected = {}
    if ctx["facts"] != expected or ctx["answers"] != prior:
        raise ValueError("unexpected facts or same-frame answers")
    return ctx

def prefix(past, plan, prior=()):
    """past ends at the current physical observation. Whitelist, never dump a whole row."""
    row = past[-1]
    ctx = checked_context(past, plan, list(prior))
    h = [state(r) for r in past[-4:]]
    history = [{"start": a, "end": b} for a, b in zip(h, h[1:])]
    refs = []
    def add(view, frame):
        ref = f"{view}@{frame}"
        if ref not in refs:
            refs.append(ref)
    # Pin the initial front frame for identity. Remove duplicate images.
    add("front", past[0]["frame"])
    for name in ctx["images"]:
        if name not in ("front", "wrist", "prev_front", "prev_wrist"):
            raise ValueError("unavailable view")
        old = name.startswith("prev_")
        if old and len(past) < 2:
            raise ValueError("no previous observation")
        add(name.removeprefix("prev_"), past[-2 if old else -1]["frame"])
    if len(refs) > 4:
        raise ValueError("view budget")
    user = dict(now=h[-1], history=history, facts=ctx["facts"],
                answers=ctx["answers"], ask=ctx["ask"], images=refs)
    sy = PROTOCOL + "\n[TASK]\n" + row["snapshot"]["task"]
    parts = [{"type":"text", "text":dumps(user)}]
    for ref in refs:
        parts += [{"type":"text", "text":ref}, {"type":"image", "image":f"rgb/{ref}.jpg"}]
    return [{"role":"system","content":sy}, {"role":"user","content":parts}]

def record(past, plan, k, prior=()):
    messages = prefix(past, plan, prior)
    # Neither meta nor target ever enters messages.
    y = plan["output"]
    branch = validate(y, plan["input"]["ask"])
    return dict(meta=dict(t=past[-1]["frame"], k=k, v=plan["version"], branch=branch, fixture_only=True),
                messages=messages, target=y)

def examples(rows, direct=False):
    for i, row in enumerate(rows):
        past = rows[:i+1]
        if direct:
            # Same action targets, no P0 short answers. Same fixed view budget as E1.
            views = ["front","wrist"] + (["prev_front"] if i else [])
            plan = dict(input=dict(images=views, facts={}, answers=[], ask=None),
                        output=row["events"][-1]["output"], version=0)
            yield record(past, plan, 1)
        else:
            seen = {}
            for k, event in enumerate(row["events"], 1):
                prior = seen.setdefault(event["version"], [])
                rec = record(past, event, k, prior)
                yield rec
                if rec["meta"]["branch"] == "fact":
                    prior.append(rec["target"])

def payload(record):
    return json.loads(record["messages"][1]["content"][0]["text"])

def check(rows, guided, direct):
    counts = Counter(r["meta"]["branch"] for r in guided)
    assert counts == {"need":1, "fact":42, "act":25, "done":1}
    assert len(direct) == 26
    assert [r["target"] for r in direct] == [r["target"] for r in guided if r["meta"]["branch"] in ("act","done")]
    for r in guided+direct:
        p = payload(r)
        assert len(p["history"]) <= 3 and len(p["images"]) <= 4
        assert all(z["start"]["frame"] < z["end"]["frame"] <= r["meta"]["t"] for z in p["history"])
        assert all(int(v.split("@")[1]) <= r["meta"]["t"] for v in p["images"])
        assert "target" not in p and "meta" not in p and "reward" not in p
    f20 = [r for r in guided if r["meta"]["t"] == 20]
    assert [(r["meta"]["k"],r["meta"]["v"],r["meta"]["branch"]) for r in f20] == [(1,1,"need"),(2,2,"fact"),(3,2,"act")]
    assert payload(f20[0])["history"] == payload(f20[2])["history"]
    assert payload(direct[5])["answers"] == [] and payload(direct[5])["ask"] is None
    assert payload(guided[0])["history"] == []
    assert payload(direct[12])["images"] == ["front@0","front@49","wrist@49","front@44"]
    assert all(a["end"] == b["frame"] for a,b in zip(rows, rows[1:]))
    # Tamper with the supervision and hidden fields; the prefix must not change.
    other = deepcopy(rows[:6])
    other[-1]["events"][-1]["output"] = {"done":True}
    other[-1].update(end=-1, reward=1, task_id="forbidden")
    assert dumps(list(examples(other))[-1]["messages"]) == dumps(f20[-1]["messages"])
    for field, bad in [("facts", {"next_mm": [1,2,3]}), ("answers", [{"fact":"from the future"}])]:
        corrupted = deepcopy(rows[:6])
        corrupted[-1]["events"][-1]["input"][field] = bad
        try:
            list(examples(corrupted))
        except ValueError:
            continue
        raise AssertionError(field)
    altered = deepcopy(rows)
    altered[6].update(front="future", wrist="future")
    altered[6]["snapshot"]["world_mm"] = [0,0,0]
    assert dumps(next(v for v in examples(altered) if v["meta"]["t"] == 20 and v["meta"]["k"] == 3)) == dumps(f20[-1])
    for patch in ({"grip":True}, {"ticks":1}, {"mm":[91,0,0]}, {"mrad":[float("nan"),0,0]}):
        try:
            validate({**direct[5]["target"], **patch}, None)
        except ValueError:
            continue
        raise AssertionError(patch)
    print("P0 fixture OK:", dict(counts), "fixed inputs:", len(direct))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data", nargs="?", default="p0-data.js")
    parser.add_argument("--out", type=Path, help="new directory; omit to only test")
    args = parser.parse_args()
    rows = load_fixture(args.data)
    guided, direct = list(examples(rows)), list(examples(rows, direct=True))
    check(rows, guided, direct)
    if args.out is None:
        return
    args.out.mkdir(parents=True, exist_ok=False)
    rgb = args.out / "rgb"
    rgb.mkdir()
    for s in rows:
        for name in ("front", "wrist"):
            data = base64.b64decode(s[name], validate=True)
            assert data.startswith(b"\xff\xd8") and data.endswith(b"\xff\xd9")
            (rgb / f"{name}@{s['frame']}.jpg").write_bytes(data)
    for name, records in (("guided",guided), ("fixed",direct)):
        with (args.out / (name+".jsonl")).open("x", encoding="utf-8") as f:
            for r in records:
                for part in r["messages"][1]["content"]:
                    if part["type"] == "image":
                        assert (args.out / part["image"]).is_file()
                f.write(dumps(r)+"\n")
    (args.out / "system.txt").write_text(direct[0]["messages"][0]["content"],encoding="utf-8")

if __name__ == "__main__":
    main()
