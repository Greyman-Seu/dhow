"""D07 protocol demo. Run with Python 3.9+. No weights, robot I/O or network.

Records use a tiny grayscale array and symbolic text. The prediction callback
stands in for generation. It receives only the public prefix. The example
does not implement a tokenizer, a model, a loss or a controller.
"""
import math
from copy import deepcopy

BASE = {
    "Direct": ("action",),
    "Grounding": ("bbox", "action"),
    "Task": ("think", "action"),
    "Precision": ("think", "bbox", "action"),
    "Motion": ("motion", "action"),
    "Full": ("think", "motion", "action"),
    "Foresight": ("video", "action"),
    "Understanding": ("$field",),
}
EXTRA = {"Zoom": ("crop_bbox", "action")}
HELD_OUT = {"MB": ("progress", "bbox", "action"),
            "BM": ("bbox", "progress", "action")}
QUERIES = {"action": 16, "video": 8}


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def coordinates(values, point=False):
    require(isinstance(values, (tuple, list)) and len(values) == (2 if point else 4),
            "coordinate count")
    require(all(type(v) in (int, float) and math.isfinite(v) and 0 <= v <= 1
                for v in values), "coordinate range")
    if not point:
        require(values[0] < values[2] and values[1] < values[3], "empty box")
    return tuple(values)


def crop(image, box):
    left, top, right, bottom = coordinates(box)
    h = len(image)
    require(h and image[0] and all(len(row) == len(image[0]) for row in image),
            "missing or ragged source")
    w = len(image[0])
    x, y = math.floor(left*w), math.floor(top*h)
    x2, y2 = math.ceil(right*w), math.ceil(bottom*h)
    return (x, y, x2, y2), tuple(tuple(row[x:x2]) for row in image[y:y2])


def request_plan(req, predict, prefix, heldout_test):
    """Use a predeclared whitelist. Never expose route labels to predict()."""
    mode = req.get("mode", "fixed")
    zoom = req.get("crop_mode", "disabled")
    preset = req.get("use_crop", False)
    require(type(preset) is bool and zoom in ("disabled", "forced", "auto"), "crop mode")
    require(not preset or zoom == "disabled", "two crop paths")
    common = {"mode", "crop_mode", "use_crop", "field"}
    registry = dict(BASE)
    if zoom != "disabled":
        registry.update(EXTRA)
    if heldout_test:
        require(mode == "fixed", "held-out order is a fixed evaluation")
        registry.update(HELD_OUT)
    if mode == "fixed":
        require(set(req) <= common | {"template_id"}, "unknown fixed parameter")
        name = req.get("template_id")
        require(name in registry and (name == "Zoom") == (zoom == "forced"),
                "fixed template or Zoom permission")
    else:
        require(mode in ("auto", "constrained_auto") and zoom != "forced", "mode")
        require(set(req) <= common | {"allowed_templates"}, "teacher hint or unknown parameter")
        allowed = tuple(req.get("allowed_templates", ()))
        require(allowed and len(set(allowed)) == len(allowed)
                and all(t in registry for t in allowed), "bad candidates")
        if "Understanding" in allowed:
            require(req.get("field") in ("text", "bbox", "point"), "specify field")
        prefix.append(("allowed", allowed))
        name = predict("route", tuple(prefix))
        require(name in allowed, "route outside allowed set")
        prefix.append(("predicted_route", name))
    fields = registry[name]
    if name == "Understanding":
        require(req.get("field") in ("text", "bbox", "point"), "field")
        fields = (req["field"],)
    # The model sees the ordered field names, never a novel held-out ID.
    prefix.append(("output_schema", fields))
    return name, fields


def replay(record, req, predict, *, frames=4, stride=1, turns=4, heldout_test=False):
    """Replay a decision. Video history and past interactions have separate limits.

    The example has one primary view, an optional wrist view, a pre-aligned
    physical snapshot, one reference and optional hints. Previous messages are
    public, versioned predictions. Physical timestamps here are milliseconds.
    """
    req = dict(req)
    frames = req.pop("history_length", frames)
    stride = req.pop("history_stride", stride)
    turns = req.pop("history_turns", turns)
    wrist = req.pop("use_wrist", False)
    sensors = {k: req.pop("use_" + k + "_text", False) for k in ("force", "tactile")}
    require(all(type(flag) is bool for flag in (wrist, *sensors.values())), "input flags")
    require(all(type(n) is int and n >= 0 for n in (frames, stride, turns))
            and stride > 0, "history budget")
    now, o = record["cutoff"], record["obs"]
    require(o["capture"] <= o["arrival"] <= now, "late observation")
    key = (o["camera"], o["frame"])
    prefix = [("instruction", o["instruction"])]
    if "reference" in o:
        prefix.append(("reference", o["reference"]))
    events = []
    view = o.get("wrist") if wrist else None
    seen = {key}
    if view is not None:
        require(view["capture"] <= view["arrival"] <= now, "late wrist view")
        seen.add(("wrist", view["frame"]))
    for capture, arrival, camera, frame in sorted(record["frames"], reverse=True):
        if camera != o["camera"] and not (camera == "wrist" and wrist):
            continue
        if capture <= arrival <= now and (camera, frame) not in seen:
            seen.add((camera, frame))
            events.append((capture, "frame", (camera, frame)))
    visible = events[::stride][:frames]
    for turn in record["history"][-turns:] if turns else ():
        require(turn["when"] <= now, "future turn")
        visible.append((turn["when"], "prediction", turn["prediction"]))
        for ack in turn["receipts"]:
            if ack["ack_ms"] <= now:
                require(ack["ack_ms"] > turn["when"], "early ACK")
                visible.append((ack["ack_ms"], "executed", tuple(ack["action"])))
    for when, kind, payload in sorted(visible, key=lambda e: e[0]):
        prefix.append((kind, when - now, payload))
    prefix.append(("image", key))
    if wrist:
        prefix.append(("wrist", ("wrist", view["frame"]) if view else "不可用"))
    for k in ("bbox", "point"):
        if k in o:
            prefix.append(("given_" + k, key, coordinates(o[k], k == "point")))
    for k, enabled in sensors.items():
        if enabled:
            prefix.append((k, o.get(k, "不可用")))
    if req.get("use_crop"):
        prefix.append(("preset_crop", key, *crop(o["source"], o["roi"])))
    name, fields = request_plan(req, predict, prefix, heldout_test)
    slots = {}
    for k in fields:
        if k in QUERIES:
            prefix.append(("begin", k))
            slots[k] = tuple(range(len(prefix), len(prefix) + QUERIES[k]))
            prefix.extend((k, i) for i in range(QUERIES[k]))
            prefix.append(("end", k))
            continue
        value = predict(k, tuple(prefix))
        if k in ("crop_bbox", "bbox", "point"):
            value = coordinates(value, k == "point")
        prefix.append(("predicted_" + k, value))
        if k == "crop_bbox":
            prefix.append(("crop_image", key, *crop(o["source"], value)))
    return name, tuple(prefix), slots


def tests():
    data = dict(cutoff=500, obs=dict(
        camera="head", frame=102, capture=485, arrival=491,
        instruction="取出匹配的零件", reference="ref-A",
        source=[[4*y+x for x in range(4)] for y in range(4)],
        roi=(0, 0, .75, .75),
        wrist=dict(frame=88, capture=477, arrival=495),
        force="Fx 上升", tactile="不可用"),
        frames=[(100, 120, "head", 99), (200, 220, "head", 100),
                (350, 510, "head", 101)],
        history=[dict(when=150, prediction="正在靠近", plan=[999],
                      receipts=[dict(ack_ms=220, action=[1, 0]),
                                dict(ack_ms=525, action=[0, 1])])],
        targets={"route": "Direct", "future": "unseen"})
    fake = dict(route="Full", think="可能滑移", motion="调整接触",
                bbox=(0, 0, .5, .5), point=(.3, .2), text="确认",
                crop_bbox=(.25, .25, .75, .75), progress="已夹两次")
    def run(req, rec=data, predictions=fake, **kw):
        return replay(rec, req, lambda field, visible: predictions[field], **kw)
    for name, fields in BASE.items():
        r = {"template_id": name}
        if name == "Understanding":
            r["field"] = "point"
        selected, seq, slots = run(r)
        require(selected == name and set(slots) == set(fields) & set(QUERIES), name)
        for k, indices in slots.items():
            require(len(indices) == QUERIES[k] and all(seq[i][0] == k for i in indices), k)
        if name == "Foresight":
            require(max(slots["video"]) < min(slots["action"]), "query order")
    direct = {"template_id": "Direct"}
    baseline = run(direct)
    require([a[-1] for a in baseline[1] if a[0] == "executed"] == [(1, 0)], "ACK")
    require([x[-1][1] for x in run(direct, stride=2)[1] if x[0]=="frame"] == [100], "stride")
    require(not any(a[0] in ("frame", "prediction", "executed")
                    for a in run(direct, frames=0, turns=0)[1]), "history off")
    changed = deepcopy(data)
    changed["targets"] = {"action": 123}
    changed["history"][0]["plan"] = [777]
    require(run(direct, changed) == baseline, "target leakage")
    changed = deepcopy(data)
    del changed["obs"]["reference"]
    require(run(direct, changed) != baseline, "reference")
    for k, hint in (("bbox", (0, 0, .5, .5)), ("point", (.25, .25))):
        changed = deepcopy(data)
        changed["obs"][k] = hint
        require(("given_" + k, ("head", 102), hint) in run(direct, changed)[1], k)
    require(run(dict(direct, use_crop=True)) != baseline, "preset crop")
    cfg = dict(mode="fixed", template_id="Precision", history_length=16,
               history_stride=5, history_turns=4, use_wrist=True, use_crop=True,
               use_force_text=False, use_tactile_text=False)
    _, seq, _ = run(cfg)
    require(("wrist", ("wrist", 88)) in seq and
            [x[-1] for x in seq if x[0] == "frame"] == [("head", 100)] and
            not any(x[0] in ("force", "tactile") for x in seq), "input flags")
    with_force = run(dict(cfg, use_force_text=True))[1]
    require(("force", "Fx 上升") in with_force and
            not any(x[0] == "tactile" for x in with_force), "force only")
    require(("tactile", "不可用") in run(dict(cfg, use_tactile_text=True))[1],
            "missing tactile")
    auto = dict(mode="auto", allowed_templates=["Direct", "Full"])
    require(run(auto)[0] == "Full", "auto")
    require(run(dict(auto, mode="constrained_auto"))[0] == "Full", "constrained")
    zoom = dict(mode="auto", crop_mode="auto", allowed_templates=["Direct", "Zoom"])
    _, seq, slots = run(zoom, predictions=dict(fake, route="Zoom"))
    ci = [i for i,x in enumerate(seq) if x[0] == "crop_image"]
    require(len(ci)==1 and ci[0]<min(slots["action"]) and
            seq[ci[0]][1:] == (("head",102), (1,1,3,3), ((5,6),(9,10))), "crop")
    for name,fields in HELD_OUT.items():
        seq = run(dict(template_id=name), heldout_test=True)[1]
        require(("output_schema", fields) in seq and
                tuple(s[0][10:] for s in seq if s[0].startswith("predicted_"))==fields[:2],
                "held-out request order")
    for bad in [dict(auto, template_id="Full"), dict(auto, allowed_templates=["Direct"]),
                dict(zoom, use_crop=True), dict(template_id="MB"), dict(template_id="Zoom")]:
        try:
            run(bad)
        except ValueError:
            continue
        raise AssertionError(bad)
    try:
        run(zoom, predictions=dict(fake, route="Zoom", crop_bbox=(.8, .3, .2, .6)))
    except ValueError:
        pass
    else:
        raise AssertionError("invalid crop")
    print("PASS | symbolic | 8 templates | history + ACK | Auto | Zoom | MB/BM")


if __name__ == "__main__":
    tests()
