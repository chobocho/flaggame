#!/usr/bin/env python3
"""청기백기 게임 에셋 생성기.

이미지·오디오 에셋은 모두 gamemaker 저장소(chobocho/gamemaker)의 코드 기반
에셋 생성기에서 뽑아 `src/assets/` 에 저장한다. 외부 파일·제3자 저작물은 없다.

    이미지  bg_day.png / bg_dusk.png  ← 데이지 퍼즐 묶음의 들판 배경(낮, 해 질 녘)
            ui_icons.png              ← '화면 단추 그림' 묶음 중 이 게임이 쓰는 아이콘만 한 줄로
    오디오  sfx_*.wav                 ← '게임 효과음 모음' 중 이 게임이 쓰는 효과음만
            bgm_field.wav             ← 서바이버 묶음의 배경 음악 '들판' (8마디 반복)
    목록    atlas.json                ← 아이콘 시트의 칸 크기와 이름 순서 (TS 가 import)

사용법:
    python3 scripts/make_assets.py [--gamemaker ../gamemaker]

gamemaker 의 생성기는 결정적(같은 명세 → 같은 바이트)이라 다시 돌려도 diff 가 없다.
표준 라이브러리만 쓴다(Pillow·ffmpeg 불필요).
"""
import argparse
import json
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "src" / "assets"

# 게임에서 쓰는 아이콘(gamemaker uiicons 의 이름). 시트에는 이 순서로 한 줄에 놓인다.
# 미사용 리소스를 남기지 않기 위해 전체 25종이 아니라 쓰는 것만 뽑는다.
ICON_NAMES = ("pause", "play", "help", "sound_on", "sound_off", "heart", "star", "restart", "hourglass")

# 게임 안 역할 → gamemaker '게임 효과음 모음'의 파일 이름(stem).
SFX_ROLES = {
    "click": "fx_click",        # 화면 단추
    "flag": "fx_swing",         # 깃발 휘두르기
    "success": "fx_coin",       # 판정 성공
    "fail": "fx_error",         # 판정 실패
    "tick": "fx_tick",          # 준비 카운트다운
    "go": "fx_go",              # 시작!
    "levelup": "fx_levelup",    # 단계 오름
    "gameover": "fx_gameover",  # 게임 끝
    "record": "fx_win",         # 최고 기록 갱신
}

# 배경 음악: 서바이버 묶음의 '음악: 들판'. 데이지 들판 배경과 분위기가 맞는다.
BGM_ID = "snd_sv_music_field"
BGM_FILE = "bgm_field.wav"

# 데이지 배경 시트에서 한 장면이 놓인 순서(daisy.SCENES 와 같다) → 출력 파일 이름.
SCENE_FILES = {"day": "bg_day.png", "dusk": "bg_dusk.png"}


def _write(name: str, data: bytes) -> None:
    path = OUT_DIR / name
    path.write_bytes(data)
    print(f"  {name:<18} {len(data) / 1024:8.1f} KB")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--gamemaker", default=str(ROOT.parent / "gamemaker"),
                    help="gamemaker 저장소 경로 (기본: ../gamemaker)")
    args = ap.parse_args()

    gm_root = Path(args.gamemaker).resolve()
    if not (gm_root / "gamemaker" / "core" / "synth.py").exists():
        print(f"[make_assets] gamemaker 저장소를 찾을 수 없습니다: {gm_root}", file=sys.stderr)
        return 1
    sys.path.insert(0, str(gm_root))

    # gamemaker 는 경로를 받은 뒤에야 import 할 수 있다.
    from gamemaker.core import pixelart as PX
    from gamemaker.core import png, synth, uiicons
    from gamemaker.core.packs import daisy
    from gamemaker.core.packs.survivors import sounds as survivors_sounds

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"[make_assets] {gm_root} → {OUT_DIR}")

    # ---- 배경: 시트(낮|해 질 녘 나란히)를 장면별로 잘라 낸다 -----------------
    rows = daisy.scene_rows()
    scene_w = len(rows[0]) // len(daisy.SCENES)
    for i, (key, _label) in enumerate(daisy.SCENES):
        part = [row[i * scene_w:(i + 1) * scene_w] for row in rows]
        _write(SCENE_FILES[key], png.encode(PX.image_from_rows(part)))

    # ---- 아이콘: 쓰는 것만 한 줄짜리 시트로 ---------------------------------
    cell = uiicons.CELL
    sheet = [[0] * (cell * len(ICON_NAMES)) for _ in range(cell)]
    for i, name in enumerate(ICON_NAMES):
        icon = PX.resize_rows(PX.rows_of(uiicons.draw_icon(name)), uiicons.G, cell)
        for y, line in enumerate(icon):
            sheet[y][i * cell:(i + 1) * cell] = line
    _write("ui_icons.png", png.encode(PX.image_from_rows(sheet)))
    atlas = {"cell": cell, "icons": list(ICON_NAMES)}
    _write("atlas.json", (json.dumps(atlas, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))

    # ---- 효과음 --------------------------------------------------------------
    specs = {stem: spec for _sid, _label, stem, spec in synth.GAME_SFX_SPECS}
    for role, stem in SFX_ROLES.items():
        # 시드는 gamemaker 와 같은 규칙(파일 이름의 crc32)이라 원본 묶음과 같은 바이트가 나온다.
        _write(f"sfx_{role}.wav", synth.wav(specs[stem], zlib.crc32(stem.encode("utf-8"))))

    # ---- 배경 음악 -----------------------------------------------------------
    bgm = next(data for sid, _label, _stem, data in survivors_sounds.make_sounds() if sid == BGM_ID)
    _write(BGM_FILE, bgm)
    return 0


if __name__ == "__main__":
    sys.exit(main())
