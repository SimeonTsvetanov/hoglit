// Every way the server refuses a request. The app gets the code; what the reader sees is written in the module of the app
// that receives it, so none of these is an ErrorCode of core.contracts.

interface ServerError {
  readonly status: number;
  /** For whoever builds or repairs the app: what is wrong and what to do next. Never shown to the reader. */
  readonly message: string;
  /** What HTTP asks for beside this status. */
  readonly headers?: Readonly<Record<string, string>>;
}

/** The refusals, each with its HTTP status. A code is permanent: apps that are already installed react to it. */
export const SERVER_ERRORS = {
  PARAMETERS_INVALID: {
    status: 400,
    message: "The address has a part of the wrong form. Correct it and send the request again.",
  },
  SIGN_IN_REQUIRED: {
    status: 401,
    message: "The request carries no valid sign-in. Sign in and send it again.",
    headers: { "WWW-Authenticate": "Bearer" },
  },
  ADDRESS_UNKNOWN: {
    status: 404,
    message:
      "The server has nothing at this address. Compare it with the files in edge/src/routes.",
  },
  // Says nothing about other readers: whether one of them has such a record is theirs to tell.
  RECORD_NOT_FOUND: {
    status: 404,
    message: "This reader has no such record. Check the kind and the id in the address.",
  },
  METHOD_NOT_ALLOWED: {
    status: 405,
    message: "This address can only be read. Send the request with GET.",
    headers: { Allow: "GET, HEAD" },
  },
  BODY_TOO_LARGE: {
    status: 413,
    message: "The body is larger than the server reads. Send it in smaller parts.",
  },
  RATE_LIMITED: {
    status: 429,
    message: "Too many requests came from this network address. Wait as long as Retry-After says.",
  },
  INTERNAL: {
    status: 500,
    message: "The server failed. Send the request again later.",
  },
  TOO_SLOW: {
    status: 504,
    message: "The answer took too long. Send the request again.",
  },
} as const satisfies Readonly<Record<Uppercase<string>, ServerError>>;

/** Names one refusal. */
export type ServerErrorCode = keyof typeof SERVER_ERRORS;

/** The body of every refusal. */
export interface ErrorBody {
  readonly error: {
    readonly code: ServerErrorCode;
    readonly message: string;
    /**
     * The same id is in the line the server logs. Nothing keeps that log yet (`observability` in wrangler.jsonc), so
     * the line is seen only by someone who watches the server while it runs.
     */
    readonly requestId: string;
  };
}
