# DR.DANG - 당뇨 환자 영양 분석 서비스 MVP

당뇨 환자가 음식 사진을 업로드하면, 관리자가 확인 후 수동으로 영양 분석 결과를 입력해주는 Concierge MVP 서비스입니다.

## 기술 스택

- **React** (Vite 기반)
- **React Router DOM** (페이지 라우팅)
- **Firebase v9** (Storage, Firestore)
- **Tailwind CSS** (스타일링)
- **Vercel** (배포)

## 프로젝트 구조

```
dr-dang-mvp/
├── src/
│   ├── pages/
│   │   ├── UserPage.jsx      # 사용자 페이지 (음식 사진 업로드)
│   │   └── AdminPage.jsx     # 관리자 페이지 (요청 관리 및 답변 작성)
│   ├── App.jsx               # 라우팅 설정
│   ├── firebaseConfig.js     # Firebase 설정
│   ├── main.jsx              # 앱 진입점
│   └── index.css             # 전역 스타일 (Tailwind CSS)
├── vercel.json               # Vercel 배포 설정
└── package.json
```

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. Firebase 설정

`.env.example` 파일을 참고하여 `.env` 파일을 생성하고 본인의 Firebase 프로젝트 설정을 입력하세요:

```bash
cp .env.example .env
```

`.env` 파일을 열어서 Firebase 설정 값을 입력:

```env
VITE_FIREBASE_API_KEY=YOUR_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID=YOUR_APP_ID
VITE_FIREBASE_MEASUREMENT_ID=YOUR_MEASUREMENT_ID
```

> **보안 참고**: `.env` 파일은 `.gitignore`에 포함되어 있어 Git에 업로드되지 않습니다.

### 3. Firebase 프로젝트 설정

Firebase Console에서 다음을 설정해야 합니다:

1. **Firestore Database** 생성
   - `requests` 컬렉션 자동 생성됨
   - 보안 규칙 설정 (개발 단계에서는 테스트 모드 사용 가능)

2. **Storage** 활성화
   - `food-images/` 경로에 이미지 저장
   - 보안 규칙 설정 필요

### 4. 개발 서버 실행

```bash
npm run dev
```

### 5. 빌드

```bash
npm run build
```

## 주요 기능

### 사용자 페이지 (`/`)

- 음식 사진 업로드
- Firebase Storage에 이미지 저장
- Firestore에 요청 문서 생성
- 실시간으로 분석 결과 대기 및 확인

### 관리자 페이지 (`/admin`)

- 대기 중인 요청 목록 확인
- 요청 선택 및 영양 정보 입력
  - 혈당 증감 예상치
  - 탄수화물, 단백질, 지방
  - 음식 섭취 가이드
- 분석 결과 전송 및 사용자 화면에 실시간 반영

## Firestore 데이터 구조

### `requests` 컬렉션

```javascript
{
  imageUrl: string,           // Firebase Storage 이미지 URL
  fileName: string,           // 저장된 파일명
  status: 'pending' | 'completed',
  createdAt: Timestamp,
  completedAt: Timestamp,     // 완료 시점
  nutritionData: {
    calories: number | null,      // 혈당 증감 예상치 (mg/dL)
    carbs: number | null,         // 탄수화물 (g)
    protein: number | null,       // 단백질 (g)
    fat: number | null,           // 지방 (g)
    notes: string | null          // 음식 섭취 가이드
  } | null,
  adminResponse: string | null
}
```

## Vercel 배포

1. GitHub에 프로젝트 푸시
2. Vercel에 프로젝트 연결
3. 자동 배포 (vercel.json 설정 포함)

`vercel.json` 파일이 포함되어 있어 SPA 라우팅이 정상적으로 작동합니다.

## 라이선스

MIT
