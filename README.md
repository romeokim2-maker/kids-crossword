# 동물·과일 십자말 놀이

초등 1학년용 십자말 풀이 게임입니다.

- 첫 화면: `public/index.html`
- 십자말 풀이: `public/crossword/index.html`
- 메모리카드: `public/memory/index.html`
- 내 그림 꾸미기(그림 살리기): `public/draw/index.html`
- 끝말잇기 기차: `public/wordchain/index.html` (낱말 `words.txt`, 손글씨 모델 `hand.bin`)
- `main` 브랜치에 올리면 GitHub Actions가 Firebase Hosting으로 자동 배포합니다.
- 필요한 비밀 값: 저장소 Settings → Secrets and variables → Actions 의 `FIREBASE_SERVICE_ACCOUNT` (Firebase 서비스 계정 키 JSON 전체)
