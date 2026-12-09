# 🚩 청기백기

음성 명령("청기 올리고 백기 내리지 마")대로 깃발을 드는 순발력 게임의 웹 버전.
HTML5 Canvas + TypeScript, 릴리스는 서버 없이 열리는 단일 `release/index.html`.

## 조작

| 동작 | 키보드 | 터치 |
|---|---|---|
| 청기 올림 / 내림 | `Q` / `A` | 왼쪽 버튼 |
| 백기 올림 / 내림 | `P` / `L` | 오른쪽 버튼 |
| 시작 / 다시 시작 | `Space` | 화면 탭 |
| 일시 정지 | `Esc` | ⏸ 버튼 |
| 소리 켜기 / 끄기 | `M` | 🔊 버튼 |
| 도움말 | `F1` | ? 버튼 |

## 개발

```bash
npm ci
npm run dev        # 개발 서버
npm test           # 단위 테스트 (vitest)
./build.sh         # 타입체크 + 빌드 + release/index.html 단일 파일 생성
```

## 에셋

이미지·오디오는 모두 [gamemaker](https://github.com/chobocho/gamemaker) 저장소의 코드 기반
생성기(도트 아이콘, 데이지 들판 배경, 효과음 합성기)에서 뽑는다. 외부 파일은 없다.

```bash
python3 scripts/make_assets.py --gamemaker ../gamemaker   # src/assets/ 재생성 (결정적)
```

쓰는 것만 뽑으므로 에셋을 추가하려면 `scripts/make_assets.py`의 목록과
`src/render/sprites.ts` / `src/audio/SoundManager.ts`의 import를 함께 고친다
(`test/assets.test.ts`가 아이콘 목록 불일치를 잡는다).
