---
name: InfraSketch
description: 대화로 고쳐 쓰는 인프라 구성도. 캔버스의 문법이 모든 화면의 문법이다.
colors:
  signal-lime: "#BCF053"
  signal-lime-hi: "oklch(93% 0.17 126)"
  signal-lime-ink: "oklch(19% 0.04 126)"
  night-paper: "#04090C"
  drafting-well: "oklch(17% 0.014 235)"
  raised-slate: "#182126"
  node-slate: "#1D252B"
  hairline: "#20282C"
  hairline-strong: "#30393F"
  ink: "#EBEFF2"
  ink-soft: "oklch(82% 0.012 230)"
  muted-steel: "#8F9AA0"
  missing-red: "#D9544B"
  missing-red-text: "#E19A96"
  warn-amber: "#EEB154"
  dot-grid: "oklch(64% 0.012 285)"
  edge-request: "#7E8F99"
  edge-async: "#AA8B74"
  edge-replication: "#7CA391"
  edge-aux: "#505D65"
  zone-dmz-brass: "#A68F68"
  zone-private-navy: "#777E9F"
  zone-public-teal: "#68959D"
  zone-external-copper: "#A68471"
  surface-card: "#111920"
  status-active: "#95BDDA"
  status-done: "#97CCAE"
  stage-flow: "#D6B98A"
  stage-infra: "#89C4C6"
  stage-sequence: "#A8ADDD"
  stage-state: "#9ACCAA"
  stage-er: "#E1A7A1"
typography:
  hero:
    fontFamily: "SUIT, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 300
    letterSpacing: "-0.02em"
  page:
    fontFamily: "SUIT, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 300
    letterSpacing: "-0.02em"
  title:
    fontFamily: "SUIT, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  body-lg:
    fontFamily: "SUIT, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "SUIT, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "SUIT, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12px"
rounded:
  control: "6px"
  surface: "8px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.signal-lime}"
    textColor: "{colors.night-paper}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.missing-red-text}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.muted-steel}"
    rounded: "{rounded.control}"
    padding: "4px 8px"
  input:
    backgroundColor: "{colors.raised-slate}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  card:
    backgroundColor: "{colors.drafting-well}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "16px"
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.muted-steel}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  tab-selected:
    backgroundColor: "{colors.raised-slate}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  status-badge:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
---

# Design System: InfraSketch

## Overview

**Creative North Star: "The Living Blueprint" (살아 있는 설계도)**

InfraSketch 는 대화로 고쳐 쓰는 설계도다. 구성도 캔버스가 이미 이 제품만의 문법을 갖고 있다: 겹겹이 들어앉은 영역, 종류마다 다른 선 모양, 선 위에 붙은 프로토콜 라벨, 잰 것에만 두르는 모서리 눈금, 점 격자 바탕. 이 체계의 일은 그 문법을 캔버스 밖으로 넓히는 것이다. 사이드바, 패널, 목록, 대화상자, 로그인까지 같은 선과 같은 모서리와 같은 라벨 말씨로 그린다. 화면이 설계도의 연장으로 읽혀야 하고, 범용 다크 모드 도구처럼 읽히면 실패다.

설계도는 도면보다 부드럽고 관제실보다 조용하다. 바탕은 푸른 검정 한 장이고, 판은 그림자 없이 머리카락 선 하나로만 갈린다. 색은 구성도가 쓴다(영역 색조, 노드 분류, 연결선 종류). 화면 틀은 무채색 강철로 물러서고, 연두 신호 하나만 "지금 할 일, 지금 고른 것, 방금 바뀐 것"을 가리킨다. 밀도는 작업 도구답게 높지만 글자는 회의 화면 공유와 내보낸 그림에서도 읽혀야 한다.

이 체계는 2026-11-10 Hallmark "Vantage · steel" 재설계(`src/styles/tokens.css`)를 이어받는다. 이번 정리에서 바뀌는 것은 둘이다. 모서리는 캔버스 값(6px·8px)을 따르고, 글자는 12px 아래로 내려가지 않는다.

**Key Characteristics:**
- 캔버스가 앞에 서고 화면 틀은 물러선다.
- 그림자 없음. 깊이는 칠 한 단과 머리카락 선으로 만든다.
- 강조색은 연두 하나. 한 화면에 칠한 연두 버튼은 하나.
- 모서리는 구성도와 같다: 조작 부품 6px(노드), 판 8px(영역), 알약은 탭과 상태 배지만.
- 라벨은 선 위의 프로토콜 라벨처럼 짧고 사실만 말한다.

## Colors

푸른 검정 위의 강철빛 무채색 틀, 구성도가 쓰는 낮은 채도의 색조들, 그리고 연두 신호 하나.

### Primary
- **Signal Lime** (`signal-lime`): 화면마다 하나뿐인 주 동작의 칠(보내기, 만들기), 포커스 링, 지금 고른 노드의 테두리, 흐름 점, 망 경계 표시. 바탕과 15:1, 노드 칠과 13:1. 연두 위 글자는 `night-paper`(14:1).
- **Signal Lime Hi** (`signal-lime-hi`), **Signal Lime Ink** (`signal-lime-ink`): 연두를 밝게 띄우거나 연두 바탕 위 짙은 글자가 필요할 때만.

### Secondary
- **Edge palette** (`edge-request` 강철, `edge-async` 모래, `edge-replication` 이끼, `edge-aux` 흑연): 연결 종류. 색만으로 가르지 않고 선 모양(실선·점선·겹선·짧은 점선)과 짝지어 쓴다. 고른 대상에 닿은 선은 같은 계열의 밝은 짝(`--edge-*-lit`)으로 바뀐다.

### Tertiary
- **Zone tints** (`zone-dmz-brass` 황동, `zone-private-navy` 남색, `zone-public-teal` 청록, `zone-external-copper` 구리, 그 밖에 리전·VPC·쿠버네티스·IDC·망 색조는 `tokens.css` 의 `--zone-tint-*`): 영역 칠·테두리·이름 태그에 옅게 섞어 쓴다. 노드 분류색(`--cat-*`)은 아이콘과 그 뒤 옅은 원에만.

### Neutral
- **Night Paper** (`night-paper`): 캔버스와 화면 전체 바탕. 사이드바와 패널도 같은 종이로 물러난다.
- **Drafting Well** (`drafting-well`): 대화상자, 카드, 로그인 상자, 입력 우물. 종이보다 한 단 밝은 판.
- **Raised Slate** (`raised-slate`): 판 위의 입력칸, 말풍선, 메뉴, 고른 줄, 선택된 탭.
- **Node Slate** (`node-slate`): 노드 칠.
- **Hairline** (`hairline`) / **Hairline Strong** (`hairline-strong`): 판 경계 / 노드·버튼·카드 테두리.
- **Ink** (`ink`), **Ink Soft** (`ink-soft`), **Muted Steel** (`muted-steel`): 본문 / 보조 라벨 / 설명·placeholder. Muted Steel 은 모든 바탕에서 5.6:1 이상.
- **Missing Red** (`missing-red` 테두리·칠, `missing-red-text` 글자), **Warn Amber** (`warn-amber`): 빠진 정보와 경고. 연두와 겹치지 않는다.

### Named Rules
**The One Signal Rule.** 연두는 "지금"만 가리킨다: 지금 누를 것, 지금 고른 것, 방금 바뀐 것. 칠한 연두 버튼은 한 화면에 하나다. 장식으로 연두를 쓰지 않는다.
"지금 할 일" 판(학습 가이드 카드)은 머리띠에 연두를 옅게(12%) 칠하고 제목과 지금 단계 점을 연두로 쓸 수 있다. 칠한 연두 버튼 하나 규칙은 그대로다.

**The Diagram Owns Color Rule.** 색조는 구성도의 것이다. 화면 틀(사이드바, 패널, 목록, 대화상자)은 무채색 강철로만 그리고, 화면 틀에서 영역·분류 색을 쓸 때는 그것이 구성도의 무언가를 가리킬 때뿐이다(예: 망 지식 목록의 망 색 점). 예외는 학습 화면의 진행 배지와 단계 종류 칩이다(Components · Learning Surfaces).

**The Token-Only Rule.** 컴포넌트에 색 값을 직접 쓰지 않는다. placeholder 를 포함한 모든 글자 색은 토큰에서 온다.

## Typography

**Body Font:** SUIT (next/font 로 `--font-suit`, ui-sans-serif 대체)
**Label/Mono Font:** ui-monospace 계열. 키, 명령, IP·포트 같은 값에만.

**Character:** 한글이 고른 그로테스크 산세리프 하나. 큰 제목은 가는 굵기(300)와 좁은 자간으로 조용하게, 작업 글자는 13px 본문 중심으로 촘촘하게.

### Hierarchy
- **Hero** (300, 32px, -0.02em): 빈 홈과 로그인 제목.
- **Page** (300, 22px, -0.02em): 화면 제목(용어 사전, 망 지식, MCP 연결).
- **Title** (600, 15px): 패널·대화상자·노드 설명의 제목.
- **Body Large** (400, 14px, 1.6): 화면 소개 글(lead), 로그인 양식, 좁은 화면에서 손가락으로 누르는 글자·입력칸.
- **Body** (400, 13px, 1.5): 본문, 버튼, 목록 줄.
- **Label** (500, 12px): 섹션 머리, 보조 라벨, 노드 아래 줄, 연결선 라벨, 시각.

### Named Rules
**The 12px Floor Rule.** 화면 틀(패널, 카드, 대화, 목록, 배지, 캔버스 위에 뜨는 팝오버·툴팁)에는 12px 아래 글자가 없다. 크기를 줄이는 대신 색(Ink Soft, Muted Steel)으로 위계를 만든다. 캔버스 안 글자(노드 부제·AZ 칩·배지 11px, 연결선 라벨 11px, 영역 이름 11–20px)는 확대·축소로 크기가 바뀌고 자동 배치 상수(`SUB_PX`, `GROUP_NAME_PX`)와 묶여 있어 이 규칙 밖에 둔다. 대화 아바타의 IS 모노그램(장식)도 예외다. 자동 검출기(impeccable detect)가 캔버스 안 11px 를 권고로 짚는 것은 이 예외 때문이다.

**The Label Voice Rule.** 라벨은 연결선 위의 `TCP 1521` 처럼 짧고 사실만 말한다. 명사로 끝내고, 버튼은 동사와 목적어로 쓴다.

## Layout

- **화면 구조:** 캔버스가 화면 전체 바탕이다. 왼쪽 사이드바(펼침 288px, 레일 56px)와 오른쪽 패널(320–720px, 끌어서 조절)은 가장자리에서 12px(`--panel-gap`) 떨어져 떠 있다. 캔버스 맞춤은 두 판 사이의 보이는 띠에 하고, 그 띠는 360px 이상을 지킨다. 도구 모음은 캔버스 위쪽, 오른쪽 패널 왼편. 캔버스 왼쪽 위(사이드바 바로 옆)에는 지금 연 「프로젝트 / 구성도」 제목 판이 떠 있고, 도구 모음이 쓰고 남은 폭만 쓴다(좁은 화면은 위 막대가 대신한다). 사이드바 줄의 ⋯ 메뉴 단추는 마우스가 있는 화면에서 줄에 올리거나 포커스가 들어올 때, 지금 연 구성도 줄에서만 자리를 차지한다. 숨은 동안은 누름을 받지 않고, 터치도 되는 기기와 좁은 창의 서랍에서는 늘 보인다.
- **간격:** 4px 단계(4, 8, 12, 16, 24). 판 안 여백 16px, 줄 사이 8px.
- **보조 페이지:** 용어 사전·망 지식·MCP 연결은 같은 셸 안에서 열린다. 내용 폭을 한 줄짜리 좁은 열로 두지 않고 캔버스 자리를 쓴다.
- **좁은 화면(너비 ≤ 640px, 또는 높이 ≤ 480px 인 가로 휴대폰):** 사이드바와 패널이 사라지고 아래 탭 막대(구성도·대화·설명·이력·흐름)로 바뀐다. 데스크톱이 중심이고, 모바일은 보기와 간단한 대화까지 되면 된다. 입력칸 글자는 16px(확대 방지).
  - 구성도는 처음부터 전체가 보이게 연다(읽을 수 있는 줌 바닥 없이, 손가락으로 벌려 확대). 휴대폰의 일은 "구성도 보기"다.
  - 떠 있는 범례는 두지 않고 도구 막대 「보기」 메뉴 아래에 넣는다. 캔버스 바닥에는 구성 정보 한 줄만 남는다.
  - 이 조건은 `Shell.tsx` 의 `NARROW_QUERY` 와 CSS 의 같은 미디어 쿼리가 함께 쓴다(하나를 바꾸면 모두 바꾼다).

### Named Rules
**The Canvas Leads Rule.** 화면 틀은 캔버스를 가리지 않는다. 떠 있는 것(구성 정보, 범례, 도구 모음)은 서로 겹치지 않고 노드를 덮지 않는다.

## Elevation & Depth

그림자를 쓰지 않는다. 깊이는 칠 한 단(Night Paper → Drafting Well → Raised Slate)과 머리카락 선(1px Hairline)으로 만든다. 떠 있는 판(사이드바·오른쪽 패널·도구 모음·제목 판·카드)만은 캔버스가 은은히 비치는 반투명 칠(55%)에 뒤 흐림(14px)을 함께 쓴다: 캔버스가 판 밑으로 이어져 보이게 하려는 것이고 높이를 만들려는 것이 아니다. 판 안이나 캔버스 위에서 뜨는 메뉴·팝오버·툴팁은 불투명하다. 뒤 흐림을 못 쓰는 브라우저와 투명 효과를 줄인 사용자(`prefers-reduced-transparency`)에게는 떠 있는 판도 불투명하다. 내세운 것과 잰 것(빈 도면, 구성 정보)에만 네 모서리에 10px 눈금(`.ticks`)을 두른다. 빈 화면은 캔버스와 같은 20px 점 격자를 깐다.

### Named Rules
**The Flat Sheet Rule.** 그림자, 흐림, 그라데이션으로 높이를 만들지 않는다(떠 있는 판의 뒤 흐림은 반투명 칠의 글자 가독성을 위한 예외). 높이가 필요하면 칠을 한 단 올리고 선을 하나 긋는다.

## Shapes

모서리는 구성도에서 온다.
- **Control** (6px, 노드와 같음): 버튼, 입력칸, 칩, 메뉴 항목, 목록에서 고른 줄.
- **Surface** (8px, 영역과 같음): 카드, 대화상자, 메뉴 판, 떠 있는 패널, 로그인 상자.
- **Pill** (999px): 탭과 상태 배지(경고 수, 버전 표시, 망 넘음 알약)만.

선은 1px 하나. 점선과 짧은 점선은 캔버스에서 영역 종류(리전·이중화·외부)를 가르는 데 쓰고, 화면 틀에서는 "아직 정해지지 않음"(미확정 가정, 빈 칸)을 뜻할 때만 쓴다.

### Named Rules
**The Same Corners Rule.** 화면의 모서리는 6px, 8px, 알약 셋뿐이다. 1px·2px·3px·4px·12px 같은 다른 값을 만들지 않는다.

## Components

### Buttons
설계도 위 도구처럼 정밀하고 조용하다. 하나의 공용 버튼이 네 변형을 갖고, 화면마다 따로 정의하지 않는다.
- **Shape:** Control (6px).
- **Primary:** Signal Lime 칠, Night Paper 글자, 600 굵기, 8px 16px. 화면마다 하나. 올리면 조금 밝게, 누르면 조금 어둡게(120ms).
- **Secondary:** 칠 없음, Hairline Strong 테두리, Ink 글자. 올리면 테두리가 Muted Steel.
- **Danger:** 칠 없음, Missing Red 테두리, Missing Red Text 글자. 되돌릴 수 없는 일에만.
- **Quiet:** 테두리 없는 글자 버튼(로그아웃, 더 보기). 누를 영역은 24px 이상.
- **Disabled:** 무채색으로 물러선다. 주 동작이 비활성일 때도 Primary 자리를 지키되 Raised Slate 칠과 Muted Steel 글자.
- **Focus:** 2px Signal Lime 링, 2px 띄움. 바로 나타난다.

### Chips
- **Style:** Raised Slate 칠, Hairline Strong 테두리, 12px, Control 모서리. 예시 문장, 참조 노드, 가정.
- **State:** 확정된 가정은 600 굵기, 미확정은 점선 테두리.

### Cards / Containers
- **Corner Style:** Surface (8px).
- **Background:** Drafting Well, 또는 바탕과 같은 종이 위 Hairline 테두리.
- **Shadow Strategy:** 없음(Flat Sheet Rule).
- **Border:** 1px Hairline Strong.
- **Internal Padding:** 16px.

### Inputs / Fields
- **Style:** Raised Slate 칠, 입력 테두리(`--line-input`, 어느 칠 위에서도 3:1), Control 모서리, 8px 12px. placeholder 는 Muted Steel.
- **Focus:** 2px Signal Lime 링(입력칸은 안쪽으로 2px).
- **Error / Disabled:** 오류는 칸 바로 아래 Missing Red Text 한 줄, 자리를 미리 잡아 레이아웃이 밀리지 않는다. 비활성은 0.55 불투명도.

### Chat
내 말과 InfraSketch 답은 색이 아니라 모양으로 가른다(말풍선에 연두를 쓰지 않는다).
- **내 말:** 오른쪽 말풍선. Raised Slate 칠, 1px Hairline Strong 테두리, Surface 8px 모서리, 8px 12px.
- **AI 답:** 말풍선 없이 머리 줄(IS 모노그램·이름·시각) 아래 본문·진행 카드·결과 칩·버튼 전체가 1px Hairline Strong 세로선 하나에 매달린다. 선은 모노그램 가운데 아래, 본문은 이름 열(28px)에 맞춘다.
- **시스템 줄:** 가운데 Muted Steel 12px(되돌림·학습 그만둠 같은 차례 밖 안내).

### Navigation
- **Sidebar:** 프로젝트 → 구성도 트리. 고른 줄은 Raised Slate 칠, 600 굵기, 왼쪽 연두 막대. 바닥에 새 프로젝트, 화면 링크 셋, 계정 줄.
- **Panel tabs:** 알약 탭(대화·설명·이력·흐름), 선택은 Raised Slate 칠.
- **Mobile:** 아래 탭 막대, 화살표 키로 이동.
- **건너뛰기:** 화면의 첫 Tab 칸들은 사이드바보다 앞의 건너뛰기다. 구성도 화면은 「대화로 건너뛰기」「캔버스로 건너뛰기」, 다른 화면은 「본문으로 건너뛰기」. 포커스를 받을 때만 사이드바 옆 위에 판 단추로 보인다.
- **조사:** 이름 뒤 조사는 받침에 맞춘다(`src/domain/josa.ts`, "관리자 앱이", "ALB가", "v2와"). "이(가)" 같은 대체 표기를 화면에 내지 않는다.

### Diagram Node (Signature)
Node Slate 칠, Hairline Strong 테두리, 6px 모서리. 왼쪽에 분류색 아이콘 원, 이름(Body 600)과 부제(Label, Ink Soft). 고르면 연두 테두리, 관련 없는 것은 흐려진다. 변경은 `node--diff-*` 로 표시한다.
- **AI 가 한 일은 남는다.** 구성을 바꾼 대화 차례가 끝나면 선택을 풀고, 추가·변경 노드에 비교 화면과 같은 테두리를 다음 조작(고르기·빈 곳 누르기·다음 차례·화면 전환)까지 남긴다.
- **비교 화면은 바뀐 곳부터.** 「바뀐 곳 보기」는 바뀐 노드들에 카메라를 맞추고 구성 정보 카드를 접는다. 띠의 「추가 n」「삭제 n」「변경 n」은 누를 때마다 그 종류의 다음 항목으로 위치 보기 한다(「1/2」).
- **영역은 이름 알약으로 고른다.** 알약(또는 포커스한 영역에서 Enter)을 누르면 영역을 고르고 설명 탭을 연다. 다시 누르면 푼다. 영역 바탕은 누르면 선택을 푼다: 리전 영역이 캔버스를 다 덮어도 풀 곳이 남는다. 고른 영역은 바깥쪽에 연두 테두리를 두르고, 그 안(하위 영역·노드까지)과 경계를 넘는 연결, 그 연결의 바깥 끝은 밝게 남는다. 그 밖의 노드·선·영역은 흐려진다(영역만 밝고 안이 흐리면 무엇을 골랐는지 안 보인다).
- **이력 줄은 무엇을 했는지.** AI 버전은 요청 글과 증감(「노드 +1 · 연결 +1」)을 번호 아래 줄에 두 줄까지. 되돌려진 차례의 대화 요약 줄은 흐리게 하고 「· 되돌림」을 붙인다.

### Legend Table + Notes (보조 페이지)
용어 사전·망 지식·MCP 연결은 도면의 범례표와 주기처럼 읽힌다.
- **범례표:** 남은 폭 전부. Hairline Strong 테두리, Surface 모서리, 머리 줄 아래 Muted Steel 선. 줄은 열(이름 | 분류 | 한 줄 설명 | 출처)로 맞추고, 열 이름 머리 줄은 눈으로만 본다(aria-hidden, 줄마다 버튼 이름으로 이미 읽힌다). 머리 줄은 목록을 내려도 화면 위에 붙어 남는다. 줄이 많으면 검색칸과 개수(「전체 중 보이는 수」)를 둔다.
- **주기 판:** 오른쪽 고정 폭(320–400px), 바탕과 같은 종이 위 Hairline Strong 테두리와 네 모서리 눈금(`.ticks`), 모서리는 각지게. 고르기 전에는 점선 테두리 안 안내 한 줄.
  - **따라온다:** 목록을 내려도 화면 위 16px 에 붙어 있다(sticky). 화면보다 길면 판 안에서 스크롤하고, 눈금은 판에 두르고 스크롤은 바깥 칸이 맡는다. 스크롤 상자(`.page`)에는 위 padding 을 두지 않는다(그만큼 붙는 자리가 밀려 줄이 비쳐 지나간다). 위 여백은 제목 margin 으로 둔다.
  - **판 머리:** 「{이름} 편집」 제목과 Quiet 「닫기」. Esc 로도 닫고, 닫으면 고른 줄로 초점을 돌려준다. 고치던 입력은 항목마다 남기고 목록 줄에 「수정 중」 배지를 붙인다.
  - **결과와 오류는 판 안에:** 저장 결과 한 줄(role=status)은 누른 버튼 옆, 오류(role=alert)는 버튼 위. 페이지 맨 위에 두지 않는다(스크롤한 자리에서 안 보인다).
  - **판을 여는 폼은 누른 자리에:** 목록 줄의 「고치기」는 그 줄 바로 아래, 「추가」는 머리 줄 바로 아래에 연다.
- **좁은 화면:** 한 열로 쌓고 열 이름 머리 줄과 되풀이되는 출처(기본 제공)는 감춘다. 줄을 고르면 주기 판으로 스크롤하고, 닫으면 고른 줄로 돌아간다(`useNotesPanel`).

### Learning Surfaces (학습 모드 화면·학습 카드)
검정 바탕 위 흰 구분선과 흰 글자만으로는 답답해 보여서, 학습 화면(`/learn` 주제 카드와 대화 탭의 학습 카드)은 선 대신 면 밝기로 나누고 색은 두 곳에만 쓴다(2026-12-16 사용자 결정: 시안 B + 시안 A 의 단계 칩).
- **면:** 주제 카드와 학습 카드 몸통은 `surface-card`(#111920, 종이와 Raised Slate 사이 한 단), 테두리는 Hairline. 단계 줄·진행 중 줄·환경 배지·예시 문장·펼친 해설은 그 위 Raised Slate 타일이고 줄 사이는 구분선 대신 6px 틈이다. 소개 글은 Muted Steel, 배우는 것은 Ink Soft 로 한 단씩 물러선다.
- **진행 배지(알약):** 진행 중 `status-active`(#95BDDA 하늘), 완료 `status-done`(#97CCAE 이끼, 앞에 ✓), 시작 전은 Muted Steel 글자만. 칠은 같은 색 16%. 상태를 색으로만 가르지 않는다(글 「3 / 12」「끝」「시작 전」과 ✓ 가 함께 있다).
- **단계 종류 칩:** 플로우 `stage-flow`(#D6B98A), 구성도 `stage-infra`(#89C4C6), 시퀀스 `stage-sequence`(#A8ADDD), 상태 `stage-state`(#9ACCAA), ER `stage-er`(#E1A7A1). 칩 글자는 단계 색, 칠은 같은 색 14%. 학습 카드 머리의 단계 단추도 같은 색(테두리 45%)이고, 끝낸 단계 뒤에 ✓. 지금 단계만 연두(One Signal Rule).
- **왜 이 색:** 모두 채도 C 0.06–0.07 로 연두(C 0.19)보다 낮아 칠한 연두 버튼과 다투지 않고, Raised Slate 위에서 7.5:1 이상(칩 칠 위 5.3:1 이상)이다. 단계 테두리 막대·번호 색·주제별 색은 쓰지 않는다.

### Auth Stage (로그인·가입·비밀번호)
넓은 화면(1080px 이상)은 화면 가운데 판 하나(560px + 440px, Surface 모서리, Hairline Strong 테두리)를 둔다. 왼쪽 반은 점 격자 위에 서비스 정의 한 줄("말로 그리는 인프라 구성도")과 이 도구의 한 장면이다. 처음 한 번은 아래 가운데에 떠 있는 대화 카드에 요청이 들어오고, 캔버스 문법(영역 알약, 노드 아이콘 원, 연결선 종류, 프로토콜 라벨)으로 노드가 600ms 간격으로 나타나 이어진다. 그 뒤로는 구성도를 지우지 않고, 대화가 "접속 흐름"과 "결제 흐름"을 번갈아 물으면 그 흐름이 연두 점과 연두 길로 지나간다(단계마다 1100ms 이동, 500ms 머묾, 닿은 노드는 연두 테두리와 잔물결 한 번). 흐름 밖 노드·선·라벨은 앱처럼 물러서고, 대화 카드의 단계 칩이 함께 켜진다. 움직임은 두 곡선(부드럽게 출발·멈춤, 등장 감속)으로만 만든다. 탭이 가려지면 멈추고, 동작 줄이기 설정이면 접속 흐름이 켜진 마지막 장면으로 멈춘다. 대화 카드는 그림자 대신 바탕색 띠로 그림에서 떼어 낸다. 오른쪽 반은 Drafting Well 양식이다. 판 바깥 바탕에는 사용자가 만든 배경 그림(`public/brand/auth-bg.webp`, 가운데가 빈 2560×1440)을 0.6 불투명도로 깐다: 가운데 빈 곳에 판이 앉고 양옆 무늬만 살짝 비치며, 불투명한 판 안으로는 들어오지 않는다(좁은 화면은 점 격자만). 두 반쪽은 위·아래 선과 높이를 함께 써서 한 물건으로 읽히고, 화면 끝까지 늘어나지 않는다(로그인은 빨리 지나가는 화면이라 그림이 양식과 떨어져 따로 놀면 안 된다). 정의 한 줄은 Page 크기로, 양식 제목(Hero)보다 한 단 낮고 설명 문장을 붙이지 않는다. 그림은 장식이라 보조기기에 숨기고 화면 제목(h1)은 양식의 것 하나다. 좁은 화면은 점 격자 위 가운데 양식 판만.

### Logo (S Flow)
꺾인 연결선 하나가 S(Sketch)를 그리며 노드 둘을 지나고, 출발점의 연두 점이 흐름 점이다(`src/ui/brand/Logo.tsx`). 로그인 화면 장면의 흐름 점과 같은 뜻이다.
- **마크:** 32 격자, 선 굵기 2, 둥근 꺾임 연결선(Muted Steel), 노드(Ink, 6px 격자 사각), 흐름 점(Signal Lime). 토큰으로만 칠한다.
- **워드마크:** SUIT, Infra 650 Ink · Sketch 450 Muted Steel, -0.02em. 마크와 11px 띄운다.
- **favicon(`src/app/icon.svg`):** Night Paper 판(7px 모서리, Hairline Strong 테두리) 위에 마크를 0.8 배로 올리고, 16px 탭에서 읽히도록 선을 굵게(2.8) 한다. 정적 파일이라 토큰 값을 글자로 적는다.

### Edge Label (Signature)
연결선 위에 붙는 프로토콜·포트 라벨(`HTTP/AJP ×2`, `TCP 1521`). Label 크기, 바탕과 같은 종이 위에 놓여 선을 끊는다. 화면 틀의 라벨 말씨는 이 라벨을 기준으로 삼는다.
- **기본으로 보인다.** 회의 화면 공유와 내보낸 그림에서는 아무도 마우스를 올리지 않는다(「보기 › 연결 이름은 마우스를 올릴 때만」으로 끌 수 있다).
- **같은 이름은 한 번.** 아무것도 고르거나 올리지 않은 화면에서, 한쪽 끝을 함께 쓰고 이름이 같은 연결은 함께 쓰는 끝에 가장 가까운 이름 하나만 `<이름> ×N` 으로 남긴다. 노드에 올리면 연결마다 제 이름으로 돌아간다.
- **이중화 묶음은 경계에서 한 줄.** 묶음 구성원 여럿이 같은 바깥 대상으로 보내는 연결은 묶음 경계에서 나가는 한 줄로 그린다. 구성원을 고르면 그 줄이 이어진 선으로 밝아진다.
- **출구선은 물러선다.** NAT 게이트웨이에 닿는 연결은 종류 모양을 지키되 흑연(`edge-aux`) 1px 로 낮추고 이름은 올렸을 때만 보인다. 고르거나 흐름에 들면 평소 색으로 밝아진다.

### Off-screen Hint
오른쪽 외부 서비스 열이 보이는 띠 밖으로 나가면 띠 가장자리(판 안쪽 8px), 묶음 높이에 「외부 서비스 2 →」 판 단추를 띄운다. 도구 모음과 같은 칠·선·Control 모서리, 연두 없음. 누르면 그 묶음으로 위치 보기 한다. 띠 안으로 24px 넘게 들어오면 사라진다.

### Motion
「흐름 표시」(선 위 연두 혜성)는 기본으로 꺼져 있다. 연두 움직임은 흐름 탭에서 고른 흐름의 단계 선에만 쓴다(One Signal Rule). AI 가 노드를 놓을 때의 빛점과 MCP 변경 유령은 「흐름 표시」와 상관없이 켜져 있고, 운영체제 동작 줄이기만 따른다.

### Loading (Skeleton)
불러오는 동안은 곧 채워질 자리를 **점선 윤곽**으로 미리 그린다(점선 = 아직 정해지지 않음). 공용 부품은 `src/ui/skeleton/` 하나다.
- **글자 자리:** 1px 점선 한 줄씩, 글자 줄과 같은 간격(13px · 1.6). 마지막 줄을 짧게 두어 문단처럼 보이게 한다.
- **상자 자리:** 영역(8px)·노드와 입력칸(6px)·알약 모서리만, 1px 점선 테두리. 회색 칠 막대와 반짝이는 띠는 쓰지 않는다.
- **움직임:** 선이 왼쪽에서 오른쪽으로 그려지고 잠시 머문 뒤 옅어지는 것 하나(줄마다 조금씩 늦게). 모션 줄이기에서는 다 그려진 채 멈춘다. 연두는 쓰지 않는다.
- **늦게 보이기:** 빠른 이동에서 깜박이지 않게 뼈대는 120ms, 링크 대기 표시는 100ms 뒤에 나타난다.
- **이미 아는 것은 그대로:** 화면 제목, 탭 이름, 범례표 열 이름, 받아 둔 사전 정의는 뼈대 대신 실제 글로 보인다.
- **알림:** 보조기기에는 `role="status"` 한 줄("…불러오는 중")로만 알리고, 점선 자리는 읽지 않는다.
- **오래 걸리는 AI 작업:** 노드 설명처럼 진행률을 알 수 없는 기다림은 10초가 넘으면 중립 글자색 한 줄로 "조금 오래 걸리고 있어요"를 덧붙인다(경고색이 아니다).
- **페이지 이동:** 사이드바 화면 링크는 누른 뒤 링크 밑에 점선 한 줄이 그려지고, 목적지는 같은 머리 여백의 뼈대(`loading.tsx`)를 먼저 보인다.
- **구성도 이동:** 사이드바에서 다른 구성도를 고르면 새 화면이 올 때까지 본문을 작업 화면 뼈대로 덮는다(`ShellMain`). 구성도 경로에는 `loading.tsx` 를 두지 않는다: 구성도를 고치는 서버 동작의 새로 그리기가 그 경계에 걸려 끝나지 않고, 남의 구성도 주소가 404 대신 200 으로 나간다.

## Do's and Don'ts

### Do:
- **Do** 버튼은 공용 버튼 하나의 변형(Primary·Secondary·Danger·Quiet)으로만 그린다.
- **Do** 모서리는 6px(조작), 8px(판), 알약(탭·배지) 셋만 쓴다.
- **Do** 위계는 크기보다 색(Ink → Ink Soft → Muted Steel)으로 만든다. 화면 틀 글자는 12px 아래로 내려가지 않는다.
- **Do** 바뀐 것, 고른 것, 지금 할 일에만 연두를 쓴다.
- **Do** 화면 틀의 구분선·목록·카드에 캔버스와 같은 1px 선과 같은 모서리를 쓴다.
- **Do** 확실하지 않은 것(미확정 가정, AI 추정 망연계)은 점선이나 "추정" 표시로 구분한다.

### Don't:
- **Don't** 그림자, 흐림, 그라데이션으로 높이를 만든다(떠 있는 판의 반투명 칠 + 뒤 흐림만 예외).
- **Don't** 화면마다 `.btn` 을 새로 정의한다.
- **Don't** 칠한 연두 버튼을 한 화면에 둘 이상 둔다.
- **Don't** 화면 틀에 영역·분류 색조를 장식으로 칠한다.
- **Don't** 별자리·네온·유리 같은 범용 "테크" 장식을 쓴다. 바탕 그림이 필요하면 설계도의 재료(점 격자, 선, 영역)로 만든다. 예외는 로그인·가입 화면 판 바깥의 사용자 배경 그림 하나다(Auth Stage). 캔버스 바닥에는 그림을 깔지 않는다: 별자리의 점과 선이 노드·연결선처럼 읽히고, 내보낸 그림과 연결선 라벨의 바탕을 흐린다.
