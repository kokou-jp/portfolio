declare module 'mammoth' {
  interface ConvertToHtmlOptions {
    arrayBuffer?: ArrayBuffer;
    path?: string;
    styleMap?: string[];
  }

  interface ConvertToHtmlResult {
    value: string;
    messages: Array<{ type: string; message: string }>;
  }

  const mammoth: {
    convertToHtml(options: ConvertToHtmlOptions): Promise<ConvertToHtmlResult>;
  };

  export default mammoth;
}
