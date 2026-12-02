/**
 * 第三方模块类型补充声明
 */
declare module 'jsonp' {
  function jsonp(
    url: string,
    opts?: Record<string, any> | null,
    cb?: (err: any, data: any) => void
  ): any;
  export = jsonp;
}
