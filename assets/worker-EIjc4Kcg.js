(function(){"use strict";const _=`
import ast
import collections
import json
import math
import sys
import time
import traceback
import types

USER_FILE = "<user>"
INPUT_FILE = "<input>"


class _StepLimitError(Exception):
    pass


def _make_serializer(obj_id_map):
    def get_small_id(obj):
        raw = id(obj)
        if raw not in obj_id_map:
            obj_id_map[raw] = len(obj_id_map) + 1
        return obj_id_map[raw]

    def serialize(val, seen, depth=0):
        if val is None:
            return {"kind": "primitive", "value": None}
        if isinstance(val, bool):
            return {"kind": "primitive", "value": val}
        if isinstance(val, int):
            return {"kind": "primitive", "value": val}
        if isinstance(val, float):
            if math.isnan(val):
                return {"kind": "special", "value": "NaN"}
            if math.isinf(val):
                return {"kind": "special", "value": "Infinity" if val > 0 else "-Infinity"}
            return {"kind": "primitive", "value": val}
        if isinstance(val, str):
            return {"kind": "primitive", "value": val[:200]}
        if isinstance(val, (types.FunctionType, types.BuiltinFunctionType, types.MethodType, type, types.ModuleType)):
            name = getattr(val, "__name__", type(val).__name__)
            return {"kind": "function", "name": str(name)}

        oid = get_small_id(val)
        if oid in seen:
            return {"kind": "ref", "id": oid}
        if depth > 8:
            if isinstance(val, (list, tuple, collections.deque)):
                return {"kind": "primitive", "value": "[...]"}
            return {"kind": "primitive", "value": "{...}"}

        seen.add(oid)

        if isinstance(val, (list, tuple, collections.deque)):
            seq = list(val)
            limit = 64
            items = [serialize(item, seen, depth + 1) for item in seq[:limit]]
            out = {"kind": "array", "id": oid, "length": len(seq), "items": items}
            if len(seq) > limit:
                out["truncated"] = True
            return out

        if isinstance(val, (set, frozenset)):
            seq = list(val)
            limit = 48
            items = [serialize(item, seen, depth + 1) for item in seq[:limit]]
            out = {"kind": "set", "id": oid, "items": items}
            if len(seq) > limit:
                out["truncated"] = True
            return out

        if isinstance(val, dict):
            pairs = list(val.items())
            limit = 48
            entries = [
                [serialize(k, seen, depth + 1), serialize(v, seen, depth + 1)]
                for k, v in pairs[:limit]
            ]
            out = {"kind": "map", "id": oid, "entries": entries}
            if len(pairs) > limit:
                out["truncated"] = True
            return out

        if hasattr(val, "__dict__"):
            attrs = [
                (str(k), v)
                for k, v in vars(val).items()
                if not str(k).startswith("__") and not callable(v)
            ]
            entries = [[k, serialize(v, seen, depth + 1)] for k, v in attrs[:48]]
            return {
                "kind": "object",
                "id": oid,
                "tag": type(val).__name__,
                "entries": entries,
            }

        return {"kind": "primitive", "value": repr(val)[:120]}

    return serialize


def _to_scalar(v):
    if v is None or isinstance(v, (bool, int, str)):
        return v
    if isinstance(v, float):
        if math.isnan(v):
            return "NaN"
        if math.isinf(v):
            return "∞" if v > 0 else "-∞"
        return v
    return str(v)


def _make_viz(pending_viz, pending_note_ref, serialize_fn):
    class _VizSDK:
        def array(self, values, pointers=None, highlight=None, sorted=None, label=None, mode=None):
            item = {
                "type": "array",
                "values": [_to_scalar(v) for v in list(values)[:64]],
            }
            if pointers:
                item["pointers"] = {str(k): int(v) for k, v in dict(pointers).items()}
            if highlight:
                item["highlight"] = [int(i) for i in highlight]
            if sorted:
                item["sorted"] = [int(i) for i in sorted]
            if label is not None:
                item["label"] = str(label)
            if mode in ("bars", "cells"):
                item["mode"] = mode
            pending_viz.append(item)

        def matrix(self, values, active=None, highlight=None, row_labels=None, col_labels=None, label=None):
            mat = [[_to_scalar(c) for c in list(row)[:24]] for row in list(values)[:24]]
            item = {"type": "matrix", "values": mat}
            if active:
                item["active"] = [[int(r), int(c)] for r, c in active]
            if highlight:
                item["highlight"] = [[int(r), int(c)] for r, c in highlight]
            if row_labels:
                item["rowLabels"] = [str(x) for x in row_labels]
            if col_labels:
                item["colLabels"] = [str(x) for x in col_labels]
            if label is not None:
                item["label"] = str(label)
            pending_viz.append(item)

        def graph(self, nodes, edges, label=None, directed=False):
            norm_nodes = []
            for n in nodes:
                if isinstance(n, dict):
                    nd = {"id": str(n.get("id", ""))}
                    if "label" in n and n["label"] is not None:
                        nd["label"] = str(n["label"])
                    if "state" in n and n["state"] is not None:
                        nd["state"] = str(n["state"])
                    norm_nodes.append(nd)
                else:
                    norm_nodes.append({"id": str(n)})
            norm_edges = []
            for e in edges:
                if isinstance(e, dict):
                    ed = {"from": str(e.get("from", e.get("u", ""))), "to": str(e.get("to", e.get("v", "")))}
                    if e.get("weight") is not None:
                        ed["weight"] = e["weight"]
                    if e.get("active"):
                        ed["active"] = True
                    if e.get("path"):
                        ed["path"] = True
                    norm_edges.append(ed)
                elif isinstance(e, (list, tuple)) and len(e) >= 2:
                    ed = {"from": str(e[0]), "to": str(e[1])}
                    if len(e) >= 3 and e[2] is not None:
                        ed["weight"] = e[2]
                    norm_edges.append(ed)
            item = {
                "type": "graph",
                "nodes": norm_nodes,
                "edges": norm_edges,
                "directed": bool(directed),
            }
            if label is not None:
                item["label"] = str(label)
            pending_viz.append(item)

        def tree(self, root, active_values=None, label=None):
            item = {
                "type": "tree",
                "root": serialize_fn(root, set()),
            }
            if active_values:
                item["activeValues"] = [_to_scalar(v) for v in active_values]
            if label is not None:
                item["label"] = str(label)
            pending_viz.append(item)

        def grid(self, rows, cols, start=None, goal=None, walls=None, visited=None, frontier=None, path=None, current=None, label=None):
            item = {"type": "grid", "rows": int(rows), "cols": int(cols)}
            if start:
                item["start"] = [int(start[0]), int(start[1])]
            if goal:
                item["goal"] = [int(goal[0]), int(goal[1])]
            if walls:
                item["walls"] = [[int(r), int(c)] for r, c in walls]
            if visited:
                item["visited"] = [[int(r), int(c)] for r, c in visited]
            if frontier:
                item["frontier"] = [[int(r), int(c)] for r, c in frontier]
            if path:
                item["path"] = [[int(r), int(c)] for r, c in path]
            if current:
                item["current"] = [int(current[0]), int(current[1])]
            if label is not None:
                item["label"] = str(label)
            pending_viz.append(item)

        def note(self, text):
            pending_note_ref[0] = str(text)

    return _VizSDK()


def _is_visible_var(name, val):
    if name.startswith("__") or name in ("viz", "_VizSDK"):
        return False
    if isinstance(val, (types.FunctionType, types.BuiltinFunctionType, types.MethodType, type, types.ModuleType)):
        return False
    return True


def run_traced_python(user_code, input_code="", max_steps=2000):
    started = time.perf_counter()
    max_steps = max(50, min(10000, int(max_steps)))
    user_lines = user_code.splitlines()
    user_line_count = max(1, len(user_lines))

    try:
        user_compiled = compile(user_code, USER_FILE, "exec")
    except SyntaxError as e:
        return json.dumps({
            "ok": False,
            "steps": [],
            "logs": [],
            "error": {
                "phase": "compile",
                "message": e.msg or str(e),
                "line": max(1, min(user_line_count, e.lineno or 1)),
                "column": e.offset or 1,
            },
            "elapsedMs": (time.perf_counter() - started) * 1000.0,
            "totalSteps": 0,
        })

    trimmed_input = (input_code or "").strip()
    input_prefix_code = None
    input_expr_code = None
    if trimmed_input:
        try:
            tree = ast.parse(trimmed_input, INPUT_FILE, "exec")
            if tree.body and isinstance(tree.body[-1], ast.Expr):
                last_expr = tree.body.pop()
                if tree.body:
                    input_prefix_code = compile(tree, INPUT_FILE, "exec")
                expr_mod = ast.Expression(body=last_expr.value)
                ast.fix_missing_locations(expr_mod)
                input_expr_code = compile(expr_mod, INPUT_FILE, "eval")
            else:
                input_prefix_code = compile(tree, INPUT_FILE, "exec")
        except SyntaxError as e:
            return json.dumps({
                "ok": False,
                "steps": [],
                "logs": [],
                "error": {
                    "phase": "compile",
                    "message": f"Input syntax error: {e.msg or str(e)}",
                    "line": 1,
                    "column": e.offset or 1,
                },
                "elapsedMs": (time.perf_counter() - started) * 1000.0,
                "totalSteps": 0,
            })

    steps = []
    logs = []
    pending_viz = []
    pending_note = [None]
    obj_id_map = {}
    serialize = _make_serializer(obj_id_map)
    viz_obj = _make_viz(pending_viz, pending_note, serialize)
    frame_ids = {}
    last_user_line = [1]
    truncated = [False]
    stdout_buf = [""]

    class _StdoutCapture:
        def write(self, s):
            if not s:
                return 0
            stdout_buf[0] += s
            while "\\n" in stdout_buf[0]:
                line_text, stdout_buf[0] = stdout_buf[0].split("\\n", 1)
                logs.append({
                    "step": len(steps),
                    "line": last_user_line[0],
                    "text": line_text,
                })
            return len(s)

        def flush(self):
            if stdout_buf[0]:
                logs.append({
                    "step": len(steps),
                    "line": last_user_line[0],
                    "text": stdout_buf[0],
                })
                stdout_buf[0] = ""

    def get_frame_id(frame):
        raw = id(frame)
        if raw not in frame_ids:
            frame_ids[raw] = len(frame_ids) + 1
        return frame_ids[raw]

    def collect_stack(top_frame):
        chain = []
        f = top_frame
        while f is not None:
            if f.f_code.co_filename == USER_FILE:
                chain.append(f)
            f = f.f_back
        chain.reverse()
        seen = set()
        out = []
        for fr in chain:
            arg_names = set(fr.f_code.co_varnames[: fr.f_code.co_argcount])
            args_rec = {}
            locals_rec = {}
            for k, v in list(fr.f_locals.items()):
                if not _is_visible_var(k, v):
                    continue
                sv = serialize(v, seen)
                if k in arg_names:
                    args_rec[k] = sv
                locals_rec[k] = sv
            out.append({
                "id": get_frame_id(fr),
                "name": fr.f_code.co_name,
                "line": max(1, min(user_line_count, fr.f_lineno)),
                "args": args_rec,
                "locals": locals_rec,
            })
        return out, seen

    user_globals = {
        "__name__": "__main__",
        "viz": viz_obj,
    }

    def trace_fn(frame, event, arg):
        if frame.f_code.co_filename != USER_FILE:
            return trace_fn
        if event not in ("call", "line", "return"):
            return trace_fn

        if len(steps) >= max_steps:
            truncated[0] = True
            raise _StepLimitError(
                f"Step limit exceeded ({max_steps} steps). Check for infinite loops or raise the step limit."
            )

        line_no = max(1, min(user_line_count, frame.f_lineno))
        last_user_line[0] = line_no
        stack, seen = collect_stack(frame)
        globals_rec = {}
        for k, v in list(user_globals.items()):
            if _is_visible_var(k, v):
                globals_rec[k] = serialize(v, seen)

        step = {
            "index": len(steps),
            "line": line_no,
            "kind": event,
            "stack": stack,
            "globals": globals_rec,
            "logCount": len(logs),
        }
        if pending_viz:
            step["viz"] = list(pending_viz)
            pending_viz.clear()
        if pending_note[0] is not None:
            step["note"] = pending_note[0]
            pending_note[0] = None
        if event == "return":
            step["returnValue"] = serialize(arg, seen)

        steps.append(step)
        return trace_fn

    orig_stdout = sys.stdout
    capture = _StdoutCapture()
    sys.stdout = capture
    final_val = None

    try:
        if trimmed_input:
            exec(user_compiled, user_globals, user_globals)
            sys.settrace(trace_fn)
            if input_prefix_code is not None:
                exec(input_prefix_code, user_globals, user_globals)
            if input_expr_code is not None:
                final_val = eval(input_expr_code, user_globals, user_globals)
        else:
            sys.settrace(trace_fn)
            exec(user_compiled, user_globals, user_globals)
    except _StepLimitError as e:
        sys.settrace(None)
        capture.flush()
        return json.dumps({
            "ok": False,
            "steps": steps,
            "logs": logs,
            "error": {
                "phase": "limit",
                "message": str(e),
                "line": last_user_line[0],
            },
            "elapsedMs": (time.perf_counter() - started) * 1000.0,
            "truncated": True,
            "totalSteps": len(steps),
        })
    except Exception as e:
        sys.settrace(None)
        capture.flush()
        err_line = last_user_line[0]
        tb = traceback.extract_tb(e.__traceback__)
        for frame_sum in reversed(tb):
            if frame_sum.filename == USER_FILE and frame_sum.lineno:
                err_line = max(1, min(user_line_count, frame_sum.lineno))
                break
        return json.dumps({
            "ok": False,
            "steps": steps,
            "logs": logs,
            "error": {
                "phase": "runtime",
                "message": f"{type(e).__name__}: {e}",
                "line": err_line,
            },
            "elapsedMs": (time.perf_counter() - started) * 1000.0,
            "truncated": truncated[0],
            "totalSteps": len(steps),
        })
    finally:
        sys.settrace(None)
        capture.flush()
        sys.stdout = orig_stdout

    return json.dumps({
        "ok": True,
        "steps": steps,
        "logs": logs,
        "returnValue": serialize(final_val, set()),
        "elapsedMs": (time.perf_counter() - started) * 1000.0,
        "truncated": truncated[0],
        "totalSteps": len(steps),
    })
`,o="https://cdn.jsdelivr.net/pyodide/v0.27.5/full/",d=`${o}pyodide.mjs`;let i=null;async function p(){return i||(i=(async()=>{self.postMessage({type:"status",status:"loading"});const n=await(await import(d)).loadPyodide({indexURL:o});return await n.runPythonAsync(_),self.postMessage({type:"status",status:"ready"}),n})().catch(s=>{throw i=null,s})),i}self.addEventListener("message",async s=>{const{id:r,code:n,options:l}=s.data,f=performance.now();try{const e=await p();e.globals.set("__algolab_user_code__",n),e.globals.set("__algolab_input_code__",l.inputCode??""),e.globals.set("__algolab_max_steps__",l.maxSteps??2e3);const t=await e.runPythonAsync("run_traced_python(__algolab_user_code__, __algolab_input_code__, __algolab_max_steps__)"),a=JSON.parse(t);self.postMessage({type:"result",id:r,result:a})}catch(e){const t=e instanceof Error?e.message:String(e),a=/fetch|network|import|load|failed/i.test(t),c={ok:!1,steps:[],logs:[],error:{phase:"runtime",message:a?`Failed to load Python (Pyodide) runtime. Check your network or switch to offline TypeScript / C mode. / 无法加载 Python (Pyodide) 运行时，请检查网络或切换至离线 TypeScript / C 模式。(${t})`:t},elapsedMs:performance.now()-f,totalSteps:0};self.postMessage({type:"result",id:r,result:c})}})})();
