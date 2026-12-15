// 글(Mermaid) 다이어그램 샘플: 종류마다 쇼핑몰 주문 예시 하나. 빈 글 다이어그램에서 「샘플 불러오기」로 넣는다.
// 업무 흐름·순서·상태·ER 는 학습 대본(대형 쇼핑몰)의 마지막 걸음 글을 그대로 쓴다. 클래스만 손으로 쓴다.
import type { TextKind } from "../diagramKinds";
import { SHOP } from "../guides/shop";
import type { TextStageId } from "../guides/types";

export interface TextSample {
  id: string;
  title: string;
  kind: TextKind;
  text: string;
}

/** 대본 단계의 마지막 걸음 글(완성된 그림). */
function finalText(stage: TextStageId): string {
  const steps = SHOP.textStages?.[stage]?.steps;
  const last = steps?.[steps.length - 1];
  if (!last) throw new Error(`쇼핑몰 대본에 ${stage} 단계 글이 없습니다`);
  return last.text;
}

const SHOP_CLASS = [
  "classDiagram",
  '  class member["회원"] {',
  "    +id: int",
  "    +name: string",
  "    +placeOrder()",
  "  }",
  '  class shop_order["주문"] {',
  "    +id: int",
  "    +status: string",
  "    +total: int",
  "    +cancel()",
  "  }",
  '  class order_item["주문 항목"] {',
  "    +quantity: int",
  "    +price: int",
  "  }",
  '  class product["상품"] {',
  "    +id: int",
  "    +name: string",
  "    +price: int",
  "  }",
  '  class payment["결제"] {',
  "    +amount: int",
  "    +method: string",
  "    +approve()",
  "  }",
  '  member "1" --> "many" shop_order : 주문한다',
  '  shop_order "1" *-- "many" order_item : 담는다',
  '  product "1" <-- "many" order_item : 가리킨다',
  '  shop_order "1" --> "0..1" payment : 결제한다',
].join("\n");

export const TEXT_SAMPLES: readonly TextSample[] = [
  { id: "shop-flow", title: "쇼핑몰 주문 처리 흐름", kind: "flowchart", text: finalText("flow") },
  { id: "shop-sequence", title: "쇼핑몰 결제 주고받는 순서", kind: "sequence", text: finalText("sequence") },
  { id: "shop-state", title: "쇼핑몰 주문 상태 변화", kind: "state", text: finalText("state") },
  { id: "shop-er", title: "쇼핑몰 주문 데이터", kind: "er", text: finalText("er") },
  { id: "shop-class", title: "쇼핑몰 주문 도메인", kind: "class", text: SHOP_CLASS },
];

export const textSamplesFor = (kind: TextKind): TextSample[] => TEXT_SAMPLES.filter((s) => s.kind === kind);
