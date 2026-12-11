// @types/jsdom 을 더하지 않고, 서버 문법 검사(src/server/mermaid/validate.ts)가 쓰는 부분만 적는다.
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string);
    window: Window & typeof globalThis;
  }
}
