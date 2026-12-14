import type { KindRules } from "./index";

export const flowchartRules: KindRules = {
  summary:
    "첫 줄은 `flowchart TD`(위에서 아래) 또는 `flowchart LR`(왼쪽에서 오른쪽). 모양은 `id[\"글\"]` 사각형, `id(\"글\")` 둥근, `id{\"글\"}` 판단, `id[(\"글\")]` 저장소. 연결은 `a --> b`, 글 붙인 연결은 `a -->|\"글\"| b`, 묶음은 `subgraph id [\"이름\"] … end`.",
  example: [
    "flowchart TD",
    '  start(["주문 시작"]) --> check{"재고 있나요?"}',
    '  check -->|"예"| pay["결제"]',
    '  check -->|"아니오"| soldout["품절 안내"]',
    '  pay --> db[("주문 저장소")]',
    '  subgraph ship ["배송"]',
    '    pack["포장"] --> send["발송"]',
    "  end",
    "  db --> pack",
  ].join("\n"),
  musts: [
    "한글이나 특수문자가 든 이름은 큰따옴표로 감싼다",
    "노드는 `id[\"글\"]` 꼴로 쓴다. 괄호·따옴표 짝을 맞추고 글은 항상 큰따옴표로 감싼다",
    "id 로 `end`·`graph`·`subgraph`·`class`·`default` 를 쓰지 않는다",
    "연결 글은 `-->|\"글\"|` 꼴로 쓴다. `-- 글 -->` 꼴은 쓰지 않는다",
    "`subgraph` 는 반드시 `end` 로 닫는다. `subgraph id [\"이름\"]` 꼴로 쓴다",
    "방향은 `TD`·`LR` 중 하나만 쓴다",
  ],
};
