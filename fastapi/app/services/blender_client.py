# glb_to_fbx.py
# Usage (단일 파일):
#   blender -b -P glb_to_fbx.py -- --in "/path/model.glb" --out "/path/model.fbx"
# Usage (폴더 일괄):
#   blender -b -P glb_to_fbx.py -- --indir "/path/glbs" --outdir "/path/fbxs"
#
# 기본축(유니티 호환): -Z Forward, Y Up
# 언리얼 호환이 필요하면 --axis_forward X --axis_up Z를 지정하세요.

import bpy
import sys
import os
import argparse
from pathlib import Path
from contextlib import contextmanager

# ------------- 유틸 -------------
def reset_blend():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0

@contextmanager
def imported_only():
    """컨텍스트 내에서 생성된 오브젝트 목록을 반환하기 위해 사용"""
    before = set(bpy.data.objects)
    yield
    after = set(bpy.data.objects)
    new_objs = list(after - before)
    for o in bpy.data.objects:
        o.select_set(False)
    for o in new_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = new_objs[0] if new_objs else None

def ensure_dir(p: Path):
    p.parent.mkdir(parents=True, exist_ok=True)

def import_gltf(path: Path):
    bpy.ops.import_scene.gltf(filepath=str(path), merge_vertices=True)

def export_fbx(path: Path, axis_forward: str, axis_up: str, only_selection: bool=True):
    ensure_dir(path)
    bpy.ops.export_scene.fbx(
        filepath=str(path),
        use_selection=only_selection,
        apply_scale_options='FBX_SCALE_UNITS',  
        bake_space_transform=True,              
        axis_forward=axis_forward,
        axis_up=axis_up,
        add_leaf_bones=False,
        use_armature_deform_only=True,
        bake_anim=True,
        bake_anim_use_all_actions=True,
        bake_anim_simplify_factor=0.0,         
        path_mode='AUTO',
        embed_textures=False                   
    )

def apply_basic_fixes(selected_only=True):
    """좌표계/스케일 정리, 트라이앵글화(옵션), 모디파이어 적용 등 기본 정리"""
    objs = [o for o in bpy.context.selected_objects] if selected_only else list(bpy.data.objects)

    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    for o in objs:
        if o.type == 'MESH':
            bpy.context.view_layer.objects.active = o
            try:
                bpy.ops.mesh.customdata_custom_splitnormals_clear()
            except:
                pass
            o.data.use_auto_smooth = True
            o.data.auto_smooth_angle = 1.22173  # 약 70도

    for o in objs:
        if o.type == 'MESH' and o.modifiers:
            bpy.context.view_layer.objects.active = o
            for m in list(o.modifiers):
                try:
                    bpy.ops.object.modifier_apply(modifier=m.name)
                except:
                    pass

def convert_one(in_path: Path, out_path: Path, axis_forward: str, axis_up: str):
    reset_blend()
    with imported_only():
        import_gltf(in_path)
    apply_basic_fixes(selected_only=True)
    export_fbx(out_path, axis_forward=axis_forward, axis_up=axis_up, only_selection=True)

def find_pairs(indir: Path, outdir: Path):
    exts = {".glb", ".gltf"}
    for p in sorted(indir.rglob("*")):
        if p.suffix.lower() in exts:
            rel = p.relative_to(indir)
            out = (outdir / rel).with_suffix(".fbx")
            yield p, out

def parse_args(argv):
    parser = argparse.ArgumentParser(description="Convert GLB/GLTF to FBX (Blender Python)")
    g = parser.add_mutually_exclusive_group(required=True)
    g.add_argument("--in", dest="in_path", type=str, help="입력 GLB/GLTF 파일 경로")
    g.add_argument("--indir", dest="in_dir", type=str, help="입력 폴더(하위 .glb/.gltf 일괄 변환)")

    g2 = parser.add_mutually_exclusive_group(required=True)
    g2.add_argument("--out", dest="out_path", type=str, help="출력 FBX 파일 경로(단일)")
    g2.add_argument("--outdir", dest="out_dir", type=str, help="출력 폴더(일괄 변환)")

    parser.add_argument("--axis_forward", type=str, default="-Z", help="FBX 전방축 (기본: -Z, Unity 호환)")
    parser.add_argument("--axis_up", type=str, default="Y", help="FBX 업축 (기본: Y, Unity 호환)")
    return parser.parse_args(argv)

def main():
    if "--" in sys.argv:
        argv = sys.argv[sys.argv.index("--") + 1:]
    else:
        argv = []

    args = parse_args(argv)

    if args.in_path:
        in_p = Path(args.in_path)
        if not in_p.exists():
            raise FileNotFoundError(f"입력 파일 없음: {in_p}")
        out_p = Path(args.out_path)
        convert_one(in_p, out_p, args.axis_forward, args.axis_up)
        print(f"[OK] {in_p} -> {out_p}")

    else:
        in_dir = Path(args.in_dir)
        out_dir = Path(args.out_dir)
        if not in_dir.exists():
            raise FileNotFoundError(f"입력 폴더 없음: {in_dir}")
        converted = 0
        for src, dst in find_pairs(in_dir, out_dir):
            try:
                convert_one(src, dst, args.axis_forward, args.axis_up)
                print(f"[OK] {src} -> {dst}")
                converted += 1
            except Exception as e:
                print(f"[FAIL] {src}: {e}")
        print(f"[DONE] Converted: {converted}")

if __name__ == "__main__":
    main()
