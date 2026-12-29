# Claude Code Hooks Desktop Application - 문서 인덱스

## 개요

Claude Code Hooks Desktop Application의 종합 문서 모음입니다. 이 문서들은 정리된 현재 시스템의 실제 상태를 반영하며, 개발자가 프로젝트를 이해하고 기여할 수 있도록 구성되었습니다.

## 📚 문서 구조

### 1. [아키텍처 개요](./architecture-overview.md)
**대상**: 시스템 설계자, 신규 개발자
**내용**: 전체 시스템 구조, 기술 스택, 설계 원칙

- 전체 시스템 아키텍처
- Frontend-Heavy 설계 철학
- Tauri + React 기술 스택
- 성능 특성 및 확장성
- 배포 모델

### 2. [통신 시스템](./communication-systems.md)
**대상**: 네트워크 개발자, 실시간 기능 담당자
**내용**: WebSocket vs REST Polling 이중 통신 시스템

- WebSocket 실시간 통신 (메인)
- REST API 폴링 (백업)
- 동적 통신 방식 전환
- 성능 비교 및 최적화
- 문제 해결 가이드

### 3. [데이터 모델 및 인터페이스](./data-models-interfaces.md)
**대상**: 백엔드 개발자, 데이터베이스 담당자
**내용**: TypeScript 데이터 모델, IndexedDB 스키마, API 인터페이스

- HookEvent, HookSession, ProjectContext 모델
- 데이터 검증 및 쿼리 유틸리티
- IndexedDB 스키마 설계
- HTTP/WebSocket API 규격
- 데이터 관리 정책

### 4. [설정 관리](./configuration-management.md)
**대상**: 시스템 관리자, DevOps 엔지니어
**내용**: 다층 설정 시스템, Tauri Store vs localStorage

- 계층적 설정 구조
- 동적 포트 관리
- 테마 및 UI 설정
- 설정 마이그레이션
- 보안 고려사항

### 5. [개발 환경 설정](./development-setup.md)
**대상**: 개발자, 새로운 기여자
**내용**: 개발 환경 구축, 빌드 프로세스, 테스트 가이드

- 시스템 요구사항
- 개발 서버 실행
- 빌드 및 배포 프로세스
- 테스트 전략
- 성능 최적화

## 🎯 빠른 시작 가이드

### 새로운 개발자를 위한 읽기 순서
1. **[아키텍처 개요](./architecture-overview.md)** - 전체 시스템 이해
2. **[개발 환경 설정](./development-setup.md)** - 개발 환경 구축
3. **[통신 시스템](./communication-systems.md)** - 실시간 기능 이해
4. **[데이터 모델](./data-models-interfaces.md)** - 데이터 구조 파악
5. **[설정 관리](./configuration-management.md)** - 설정 시스템 이해

### 역할별 중점 문서

#### 🎨 Frontend 개발자
- [아키텍처 개요](./architecture-overview.md) - React/TypeScript 구조
- [통신 시스템](./communication-systems.md) - WebSocket/Polling Hooks
- [데이터 모델](./data-models-interfaces.md) - TypeScript 인터페이스

#### ⚙️ Backend 개발자
- [아키텍처 개요](./architecture-overview.md) - Rust/Tauri 구조
- [데이터 모델](./data-models-interfaces.md) - API 스키마
- [개발 환경 설정](./development-setup.md) - Rust 빌드 프로세스

#### 🔧 DevOps 엔지니어
- [설정 관리](./configuration-management.md) - 배포 설정
- [개발 환경 설정](./development-setup.md) - CI/CD 파이프라인
- [아키텍처 개요](./architecture-overview.md) - 배포 모델

#### 🏗️ 시스템 아키텍트
- [아키텍처 개요](./architecture-overview.md) - 전체 설계
- [통신 시스템](./communication-systems.md) - 실시간 아키텍처
- [데이터 모델](./data-models-interfaces.md) - 데이터 아키텍처

## 🔄 현재 시스템 상태

### ✅ 완성된 기능
- **Desktop Application**: Tauri 기반 크로스 플랫폼 앱
- **Real-time Communication**: WebSocket + REST Polling 이중 시스템
- **Local Storage**: IndexedDB 기반 완전 클라이언트 사이드 저장
- **Configuration Management**: Tauri Store + localStorage 다층 설정
- **Development Environment**: Bun + Vite + TypeScript 현대적 개발 환경

### 🎯 핵심 특징
- **Simplified Architecture**: 불필요한 복잡성 제거
- **TypeScript Compilation**: 컴파일 오류 완전 해결
- **Cross-platform**: Windows, macOS, Linux 지원
- **Real-time Updates**: 100ms 미만 UI 응답 시간
- **Offline Capability**: 완전한 로컬 데이터 저장

### 📊 성능 메트릭
- **빌드 시간**: < 2분 (전체 애플리케이션)
- **앱 시작 시간**: < 3초
- **메모리 사용량**: < 150MB
- **패키지 크기**: < 50MB (압축)

## 🛠️ 기술 스택 요약

### Frontend
- **React 19.1.0** - UI 프레임워크
- **TypeScript** - 타입 안전성
- **Tailwind CSS** - 스타일링
- **Vite** - 빌드 도구
- **Dexie.js** - IndexedDB 래퍼
- **Chart.js** - 데이터 시각화

### Backend
- **Rust** - 시스템 프로그래밍
- **Tauri 2.x** - 데스크톱 프레임워크
- **Warp** - HTTP 웹 서버
- **Tokio** - 비동기 런타임

### Development Tools
- **Bun** - 패키지 매니저 및 런타임
- **Vitest** - 테스트 프레임워크
- **ESLint + Prettier** - 코드 품질
- **GitHub Actions** - CI/CD

## 📈 프로젝트 진화

### 이전 상태에서의 주요 변경사항
1. **아키텍처 단순화**: 복잡한 프로젝트 관련 기능 제거
2. **TypeScript 안정성**: 모든 컴파일 오류 해결
3. **통신 시스템 개선**: 안정적인 WebSocket + Polling 이중화
4. **설정 시스템 강화**: 다양한 환경 지원
5. **개발 경험 향상**: 현대적 도구와 워크플로우

### 설계 철학
- **단순성 우선**: 복잡성보다 명확성
- **사용자 중심**: 개발자 경험 최우선
- **안정성 확보**: 에러 없는 빌드 및 실행
- **확장성 고려**: 미래 요구사항 대응 가능

## 🤝 기여 가이드

### 기여 전 필독
1. **[개발 환경 설정](./development-setup.md)** - 로컬 환경 구축
2. **[아키텍처 개요](./architecture-overview.md)** - 설계 철학 이해
3. 해당 영역의 전문 문서 숙지

### 문서 업데이트
- 새로운 기능 추가 시 관련 문서 업데이트
- 아키텍처 변경 시 영향 받는 모든 문서 검토
- 사용자 시나리오 중심의 실용적 문서 작성

## 📞 지원 및 문의

### 이슈 리포팅
- GitHub Issues를 통한 버그 리포트
- 재현 가능한 최소 예제 제공
- 관련 문서 섹션 명시

### 개선 제안
- 새로운 기능에 대한 RFC (Request for Comments)
- 성능 최적화 아이디어
- 사용자 경험 개선 제안

---

**최종 업데이트**: 2025-09-20
**문서 버전**: 1.0.0
**대상 애플리케이션 버전**: 0.1.0

이 문서들은 Claude Code Hooks Desktop Application의 현재 상태를 정확히 반영하며, 지속적으로 업데이트됩니다.