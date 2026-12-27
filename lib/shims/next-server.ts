export interface NextRequest extends Request {
  nextUrl: URL;
  cookies: {
    get: (name: string) => { value?: string } | undefined;
    set: (options: any) => void;
  };
}

export class NextResponse extends Response {
  static next(_init?: any) {
    return new NextResponse();
  }
  static redirect(url: string | URL, _status?: number) {
    return new NextResponse(null, { status: 302, headers: { Location: url.toString() } });
  }
  cookies = {
    set: (_name: any, _value?: any, _options?: any) => {},
  };
}
