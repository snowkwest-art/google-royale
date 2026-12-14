declare module 'virtual:content-index' {
  const index: import('./types').ContentIndex;
  export default index;
}

declare module 'virtual:sd-index' {
  const index: import('./types').SdIndex;
  export default index;
}

declare module 'virtual:base-index' {
  const index: import('./types').BaseIndexItem[];
  export default index;
}
